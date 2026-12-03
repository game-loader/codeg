//! The primary assistant's durable outbox for work on saved Codeg peers.
//! A peer owns its work task; only this database owns the intent and delivery.

mod operation;

use std::sync::Arc;
use std::time::Duration;

use chrono::Utc;
use futures_util::{stream, StreamExt};
use reqwest::{Client, StatusCode, Url};
use sea_orm::{
    sea_query::{Expr, OnConflict},
    ActiveEnum, ColumnTrait, EntityTrait, QueryFilter, QueryOrder, QuerySelect, Set,
};
use serde::{de::DeserializeOwned, Deserialize};
use serde_json::{json, Value};
use uuid::Uuid;

use super::engine::PersonalAgentEngine;
use super::tools::workspace::WorkspaceTaskRequest;
use crate::db::entities::personal_agent::BotKind;
use crate::db::entities::personal_agent_timeline::TimelineKind;
use crate::db::entities::work_task::WorkTaskStatus;
use crate::db::service::personal_agent_service::{self as svc, NewEvent, NewRow};
use crate::db::service::remote_workspace_connection_service as connections;
use crate::models::{RemoteWorkspaceConnectionInfo, ToHeaderMap};

const PROJECTS: &str = "personal_agent_peer_projects";
const SUBMIT: &str = "personal_agent_peer_submit";
const STATUS: &str = "personal_agent_peer_status";
const CONCURRENCY: usize = 4;
const POLL_SECS: u64 = 5;
const POLL_LIMIT: u64 = 16;
const PROJECTS_MAX_BYTES: usize = 1024 * 1024;
const SNAPSHOT_MAX_BYTES: usize = 128 * 1024;
const RESULT_MAX_BYTES: usize = 16 * 1024;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PeerProjects {
    instance_id: String,
    projects: Vec<PeerProject>,
}

#[derive(Deserialize)]
struct PeerProject {
    id: i32,
    name: String,
    path: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Snapshot {
    operation_id: String,
    task_id: i32,
    folder_id: i32,
    status: WorkTaskStatus,
    result: Option<String>,
}

async fn primary_id(engine: &PersonalAgentEngine) -> Result<i32, String> {
    if engine.fixed_bot_id().is_some() {
        return Err("Only the primary assistant can dispatch remote work.".into());
    }
    svc::primary_bot(&engine.db.conn)
        .await
        .map_err(|_| "Could not read the primary assistant.".to_string())?
        .map(|row| row.id)
        .ok_or_else(|| "Set up the primary assistant first.".into())
}

fn http_client() -> Result<Client, String> {
    Client::builder()
        .timeout(Duration::from_secs(8))
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|_| "Could not initialize the remote workspace HTTP client.".into())
}

pub(crate) async fn projects(engine: &PersonalAgentEngine) -> Result<Value, String> {
    primary_id(engine).await?;
    let peers = connections::list(&engine.db.conn)
        .await
        .map_err(|_| "Could not read saved remote workspace connections.".to_string())?;
    let client = http_client()?;
    let hosts = stream::iter(peers.into_iter().map(|peer| {
        let client = &client;
        async move {
            let response =
                post::<PeerProjects>(client, &peer, PROJECTS, json!({}), PROJECTS_MAX_BYTES)
                    .await
                    .and_then(|found| {
                        if !valid_instance_id(&found.instance_id) {
                            return Err(PeerError::retry(
                                "The remote workspace returned an invalid instance ID.",
                            ));
                        }
                        Ok(found)
                    });
            match response {
                Ok(found) => json!({
                    "hostId": peer.id, "name": peer.name, "instanceId": found.instance_id,
                    "projects": found.projects.into_iter().filter(|p| p.id > 0).map(|p| json!({
                        "id": p.id, "name": redact(&peer, p.name), "path": redact(&peer, p.path),
                    })).collect::<Vec<_>>(),
                    "error": null,
                }),
                Err(error) => json!({
                    "hostId": peer.id, "name": peer.name, "instanceId": null,
                    "projects": [], "error": error.message,
                }),
            }
        }
    }))
    .buffered(CONCURRENCY)
    .collect::<Vec<_>>()
    .await;
    Ok(json!({ "hosts": hosts }))
}

/// Record an intent before any peer I/O. A repeated key returns the same
/// operation even if the connection is now offline, edited, or removed.
pub(crate) async fn submit(
    engine: &PersonalAgentEngine,
    request: &WorkspaceTaskRequest,
    approved_revision: Option<&str>,
) -> Result<Value, String> {
    let bot_id = primary_id(engine).await?;
    let (host_id, project_id) = (request.host_id, request.project_id);
    let instance_id = request.instance_id.as_str();
    let request_key = request.request_key.as_str();
    let title = request.title.trim();
    let prompt = request.prompt.trim();
    if host_id <= 0 || project_id <= 0 || !valid_instance_id(instance_id) {
        return Err("Select a saved server and project from the remote project list.".into());
    }
    if title.is_empty() || prompt.is_empty() || title.len() > 1024 || prompt.len() > 64 * 1024 {
        return Err("Supply a title (up to 1 KiB) and a task prompt (up to 64 KiB).".into());
    }
    if request_key.trim().is_empty() || request_key.len() > 1024 {
        return Err("A stable request key of at most 1 KiB is required.".into());
    }

    let conn = &engine.db.conn;
    if let Some(row) = recorded(engine, bot_id, request, approved_revision).await? {
        return Ok(row);
    }
    let peer = connections::get(conn, host_id)
            .await
            .map_err(|_| "Could not read the saved remote workspace connection.".to_string())?
            .ok_or_else(|| "The remote connection was removed. Add it in Remote Workspaces and select the project again.".to_string())?;
    checked_endpoint(&peer, SUBMIT).map_err(|error| error.message)?;
    if approved_revision.is_some_and(|revision| revision != peer.config_revision) {
        return Err("The workspace connection changed after approval was requested. Select the project again.".into());
    }
    operation::Entity::insert(operation::ActiveModel {
        operation_id: Set(Uuid::new_v4().to_string()),
        bot_id: Set(bot_id),
        request_key: Set(request_key.to_string()),
        host_id: Set(host_id),
        host_name: Set(peer.name),
        config_revision: Set(peer.config_revision),
        instance_id: Set(instance_id.to_string()),
        folder_id: Set(project_id),
        title: Set(title.to_string()),
        prompt: Set(prompt.to_string()),
        status: Set("queued".into()),
        next_attempt_at: Set(Utc::now().timestamp()),
        ..Default::default()
    })
    .on_conflict(
        OnConflict::columns([operation::Column::BotId, operation::Column::RequestKey])
            .do_nothing()
            .to_owned(),
    )
    .exec_without_returning(conn)
    .await
    .map_err(|_| "Could not save the remote task intent.".to_string())?;

    recorded(engine, bot_id, request, approved_revision)
        .await?
        .ok_or_else(|| "The remote task intent was not saved.".to_string())
}

/// Read the receipt for this intent without creating work. This also settles
/// an approval interrupted after its durable outbox write but before the UI update.
pub(super) async fn recorded(
    engine: &PersonalAgentEngine,
    bot_id: i32,
    request: &WorkspaceTaskRequest,
    approved_revision: Option<&str>,
) -> Result<Option<Value>, String> {
    let Some(row) = operation::Entity::find()
        .filter(operation::Column::BotId.eq(bot_id))
        .filter(operation::Column::RequestKey.eq(request.request_key.as_str()))
        .one(&engine.db.conn)
        .await
        .map_err(|_| "Could not read the remote work outbox.")?
    else {
        return Ok(None);
    };
    if row.host_id != request.host_id
        || row.instance_id != request.instance_id
        || row.folder_id != request.project_id
        || row.title != request.title.trim()
        || row.prompt != request.prompt.trim()
        || approved_revision.is_some_and(|revision| revision != row.config_revision)
    {
        return Err("This request key already belongs to a different remote task intent.".into());
    }
    Ok(Some(operation_json(&row)))
}

pub(crate) async fn status(
    engine: &PersonalAgentEngine,
    operation_id: &str,
) -> Result<Value, String> {
    let bot_id = primary_id(engine).await?;
    let id = Uuid::parse_str(operation_id)
        .map_err(|_| "Supply the operation ID returned when dispatching remote work.")?;
    operation::Entity::find_by_id(id.to_string())
        .filter(operation::Column::BotId.eq(bot_id))
        .one(&engine.db.conn)
        .await
        .map_err(|_| "Could not read the remote task status.".to_string())?
        .map(|row| operation_json(&row))
        .ok_or_else(|| "No such remote task for this assistant.".into())
}

fn operation_json(row: &operation::Model) -> Value {
    json!({
        "operationId": row.operation_id, "hostId": row.host_id, "hostName": row.host_name,
        "instanceId": row.instance_id, "folderId": row.folder_id, "taskId": row.task_id,
        "status": row.status, "result": row.result, "lastError": row.last_error,
        "finished": row.finished, "retryAt": (!row.finished).then_some(row.next_attempt_at),
    })
}

fn valid_instance_id(id: &str) -> bool {
    !id.trim().is_empty() && id.len() <= 128 && !id.chars().any(char::is_control)
}

pub(super) async fn run(engine: Arc<PersonalAgentEngine>) {
    let client = match http_client() {
        Ok(client) => client,
        Err(message) => {
            tracing::warn!("[personal_agent] {message}");
            return;
        }
    };
    let mut ticker = tokio::time::interval(Duration::from_secs(POLL_SECS));
    ticker.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);
    loop {
        ticker.tick().await;
        if let Err(e) = poll(&engine, &client, Utc::now().timestamp()).await {
            tracing::warn!("[personal_agent] remote outbox: {e}");
        }
    }
}

/// Run one bounded reconciliation pass. A crash after a POST replays the same
/// operation ID. An acknowledged task is queried only by its operation ID.
pub(crate) async fn poll(
    engine: &PersonalAgentEngine,
    client: &Client,
    now: i64,
) -> Result<(), String> {
    if engine.fixed_bot_id().is_some() {
        return Err("Only the primary assistant can reconcile remote work.".into());
    }
    let due = operation::Entity::find()
        .filter(operation::Column::Reported.eq(false))
        .filter(operation::Column::NextAttemptAt.lte(now))
        .order_by_asc(operation::Column::NextAttemptAt)
        .order_by_asc(operation::Column::OperationId)
        .limit(POLL_LIMIT)
        .all(&engine.db.conn)
        .await
        .map_err(|_| "Could not read due remote tasks.".to_string())?;
    stream::iter(due)
        .for_each_concurrent(CONCURRENCY, |row| async move {
            if let Err(e) = reconcile(engine, client, row, now).await {
                tracing::warn!("[personal_agent] remote outbox: {e}");
            }
        })
        .await;
    Ok(())
}

async fn reconcile(
    engine: &PersonalAgentEngine,
    client: &Client,
    mut row: operation::Model,
    now: i64,
) -> Result<(), String> {
    let conn = &engine.db.conn;
    let owner = svc::get_bot_any(conn, row.bot_id)
        .await
        .map_err(|_| "Could not verify the owner of a remote task.".to_string())?;
    if !owner.is_some_and(|owner| owner.kind == BotKind::Primary) {
        return Err("A remote task is missing its original primary assistant.".into());
    }
    if !row.finished {
        let version = row.version;
        let outcome = contact(engine, client, &row).await;
        match outcome {
            Ok(snapshot) => {
                row.task_id = Some(snapshot.task_id);
                row.status = snapshot.status.to_value();
                row.result = snapshot.result;
                row.last_error = None;
                row.failures = 0;
                row.finished = matches!(
                    snapshot.status,
                    WorkTaskStatus::Review
                        | WorkTaskStatus::Done
                        | WorkTaskStatus::Failed
                        | WorkTaskStatus::Canceled
                );
                row.next_attempt_at = now + POLL_SECS as i64;
            }
            Err(error) => {
                row.last_error = Some(error.message);
                if error.permanent {
                    row.status = "failed".into();
                    row.result = None;
                    row.finished = true;
                } else {
                    row.failures = (row.failures + 1).min(7);
                    row.next_attempt_at = now + (POLL_SECS as i64 * (1 << row.failures)).min(300);
                }
            }
        }
        let changed = operation::Entity::update_many()
            .col_expr(operation::Column::Version, Expr::value(version + 1))
            .col_expr(operation::Column::TaskId, Expr::value(row.task_id))
            .col_expr(operation::Column::Status, Expr::value(row.status.clone()))
            .col_expr(operation::Column::Result, Expr::value(row.result.clone()))
            .col_expr(
                operation::Column::LastError,
                Expr::value(row.last_error.clone()),
            )
            .col_expr(operation::Column::Failures, Expr::value(row.failures))
            .col_expr(
                operation::Column::NextAttemptAt,
                Expr::value(row.next_attempt_at),
            )
            .col_expr(operation::Column::Finished, Expr::value(row.finished))
            .filter(operation::Column::OperationId.eq(&row.operation_id))
            .filter(operation::Column::Version.eq(version))
            .exec(conn)
            .await
            .map_err(|_| "Could not save a remote task update.")?;
        if changed.rows_affected == 0 {
            return Ok(());
        }
    }
    if row.finished {
        report(engine, &row).await?;
    }
    Ok(())
}

async fn contact(
    engine: &PersonalAgentEngine,
    client: &Client,
    row: &operation::Model,
) -> Result<Snapshot, PeerError> {
    let peer = connections::get(&engine.db.conn, row.host_id)
        .await
        .map_err(|_| PeerError::retry("Could not read the saved remote workspace connection."))?
        .ok_or_else(|| PeerError::stop("The saved remote connection was removed. Verify the task on the original server before dispatching again."))?;
    if peer.config_revision != row.config_revision {
        return Err(PeerError::stop("The saved remote connection or its credentials changed. Verify the task on the original server before dispatching again."));
    }
    let mut body = json!({ "instanceId": row.instance_id, "operationId": row.operation_id });
    let command = if row.task_id.is_some() {
        STATUS
    } else {
        body["folderId"] = json!(row.folder_id);
        body["title"] = json!(row.title);
        body["prompt"] = json!(row.prompt);
        SUBMIT
    };
    let mut snapshot: Snapshot = post(client, &peer, command, body, SNAPSHOT_MAX_BYTES).await?;
    if snapshot.operation_id != row.operation_id
        || snapshot.folder_id != row.folder_id
        || snapshot.task_id <= 0
        || row.task_id.is_some_and(|id| id != snapshot.task_id)
    {
        return Err(PeerError::stop("The remote workspace returned a different task. Verify the operation on the original server."));
    }
    snapshot.result = snapshot
        .result
        .map(|text| result_excerpt(redact(&peer, text)))
        .filter(|text| !text.trim().is_empty());
    Ok(snapshot)
}

async fn report(engine: &PersonalAgentEngine, row: &operation::Model) -> Result<(), String> {
    // Coordinate with primary deletion, which can rename its event keys.
    let _life = super::bots::PRIMARY_LIFE.lock().await;
    let conn = &engine.db.conn;
    let current = engine
        .agent_row()
        .await
        .is_some_and(|bot| bot.id == row.bot_id);
    let key = format!("remote_work:{}", row.operation_id);
    let body = format!(
        "Remote task “{}” on {} is {} (operation {}).",
        row.title.replace(['<', '>'], ""),
        row.host_name.replace(['<', '>'], ""),
        row.status,
        row.operation_id,
    );
    let detail = row.last_error.as_deref().or(row.result.as_deref());
    let mut summary = body.clone();
    if let Some(detail) = detail {
        let excerpt = truncate(super::spec_text::cards_as_text(detail).into_owned(), 2000)
            .replace('<', "&lt;")
            .replace('>', "&gt;");
        summary.push_str(&format!(" Remote report: {excerpt}"));
    }
    let mut card = NewRow::new(TimelineKind::Result, body.clone());
    card.data = Some(json!({
        "title": row.title,
        "mode": "task",
        "state": if row.status == "done" { "completed" } else { row.status.as_str() },
        "excerpt": detail,
        "gist": detail.and_then(super::gist::plain_gist),
        "remote_work": operation_json(row),
    }));
    // Service deduplicates using the scoped key. Also check the original key
    // if a crash interrupted primary deletion before it scoped old events.
    if current
        || svc::event_by_source_key(conn, row.bot_id, &key)
            .await
            .map_err(|_| "Could not check remote result delivery.")?
            .is_none()
    {
        let inserted = svc::insert_event_with_row(
            conn,
            row.bot_id,
            NewEvent {
                kind: "remote_work".into(),
                source_key: key,
                coalesce_key: None,
                summary,
                payload: None,
                wake: current,
                lineage: Default::default(),
            },
            card,
        )
        .await
        .map_err(|_| "Could not deliver a remote task result.")?;
        if current {
            if let Some((_, row)) = inserted {
                engine.emit_rows(vec![svc::to_row(row)]);
            }
            engine.nudge();
        }
    }
    operation::Entity::update_many()
        .col_expr(operation::Column::Reported, Expr::value(true))
        .filter(operation::Column::OperationId.eq(&row.operation_id))
        .exec(conn)
        .await
        .map_err(|_| "Could not mark a remote result delivered.")?;
    Ok(())
}

struct PeerError {
    message: String,
    permanent: bool,
}

impl PeerError {
    fn retry(message: &str) -> Self {
        Self {
            message: message.into(),
            permanent: false,
        }
    }

    fn stop(message: &str) -> Self {
        Self {
            message: message.into(),
            permanent: true,
        }
    }
}

fn checked_endpoint(peer: &RemoteWorkspaceConnectionInfo, command: &str) -> Result<Url, PeerError> {
    if peer.token.trim().is_empty() || peer.config_revision.is_empty() {
        return Err(PeerError::stop("The saved remote connection has no usable credentials. Set it up again in Remote Workspaces."));
    }
    let invalid = || {
        PeerError::stop(
            "The saved remote workspace URL is invalid. Correct it in Remote Workspaces.",
        )
    };
    let mut url = Url::parse(&peer.base_url).map_err(|_| invalid())?;
    if !matches!(url.scheme(), "http" | "https")
        || url.host_str().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return Err(invalid());
    }
    url.path_segments_mut()
        .map_err(|_| invalid())?
        .pop_if_empty()
        .push("api")
        .push(command);
    Ok(url)
}

async fn post<T: DeserializeOwned>(
    client: &Client,
    peer: &RemoteWorkspaceConnectionInfo,
    command: &str,
    body: Value,
    max_bytes: usize,
) -> Result<T, PeerError> {
    // Never surface raw HTTP errors, URLs, or response bodies from a proxy.
    let network_error = |_| {
        PeerError::retry("The remote workspace is offline or unreachable. Check the server and network connection. Codeg will retry.")
    };
    let mut response = client
        .post(checked_endpoint(peer, command)?)
        .bearer_auth(peer.token.trim())
        .headers(peer.headers.to_header_map())
        .json(&body)
        .send()
        .await
        .map_err(network_error)?;
    match response.status() {
        status if status.is_success() => {}
        StatusCode::UNAUTHORIZED | StatusCode::FORBIDDEN => {
            return Err(PeerError::retry("The remote workspace rejected authentication. Check access on the original server and its saved connection."));
        }
        StatusCode::CONFLICT | StatusCode::PRECONDITION_FAILED => {
            return Err(PeerError::stop("The remote workspace refused the operation or its instance ID. Verify the original server and refresh the project list."));
        }
        StatusCode::BAD_REQUEST | StatusCode::UNPROCESSABLE_ENTITY | StatusCode::GONE => {
            return Err(PeerError::stop("The remote workspace rejected the task or instance ID. Refresh the project list and verify the original server."));
        }
        StatusCode::NOT_FOUND => {
            return Err(PeerError::stop("The remote workspace could not find the operation or project. Check the original server and verify the task before dispatching again."));
        }
        StatusCode::NOT_IMPLEMENTED => {
            return Err(PeerError::retry("The remote workspace does not support assistant dispatch yet. Upgrade the original server."));
        }
        status if status.is_redirection() => {
            return Err(PeerError::retry("The remote workspace redirected the request. Check the saved server URL and proxy configuration."));
        }
        _ => return Err(PeerError::retry("The remote workspace could not process the request. Check the server. Codeg will retry.")),
    }
    let too_large = || PeerError::retry("The remote workspace response exceeded the size limit.");
    if response
        .content_length()
        .is_some_and(|len| len > max_bytes as u64)
    {
        return Err(too_large());
    }
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(network_error)? {
        if chunk.len() > max_bytes - bytes.len() {
            return Err(too_large());
        }
        bytes.extend_from_slice(&chunk);
    }
    serde_json::from_slice(&bytes).map_err(|_| PeerError::retry("The remote workspace returned an invalid response. Check that it supports assistant dispatch."))
}

fn redact(peer: &RemoteWorkspaceConnectionInfo, mut text: String) -> String {
    for secret in std::iter::once(peer.token.trim())
        .chain(peer.headers.iter().map(|header| header.value.trim()))
        .filter(|secret| !secret.is_empty())
    {
        text = text.replace(secret, "[redacted]");
    }
    text
}

/// Bound a report before serializing it on the execution server or storing it
/// on the owner when it came from a peer returning longer reports.
pub(crate) fn result_excerpt(text: String) -> String {
    truncate(text, RESULT_MAX_BYTES)
}

fn truncate(mut text: String, max_bytes: usize) -> String {
    if text.len() > max_bytes {
        let mut end = max_bytes - '…'.len_utf8();
        while !text.is_char_boundary(end) {
            end -= 1;
        }
        text.truncate(end);
        text.push('…');
    }
    text
}

#[cfg(test)]
mod tests;
