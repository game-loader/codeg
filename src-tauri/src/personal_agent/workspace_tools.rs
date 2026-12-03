//! The primary assistant's MCP entry points for work on a configured workspace.

use std::sync::Arc;

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};

use super::super::engine::PersonalAgentEngine;
use super::super::notices::{Confirming, ProposalAction};
use super::super::remote_work;
use super::ToolOutcome;
use crate::db::entities::personal_agent::BotKind;
use crate::db::entities::personal_agent_dispatch::DispatchMode;
use crate::db::entities::personal_agent_notice::{NoticeKind, NoticeState};
use crate::db::service::{personal_agent_service as svc, remote_workspace_connection_service};

pub(super) const LIST: &str = "workspace_project_list";
pub(super) const DISPATCH: &str = "workspace_task_dispatch";
pub(super) const STATUS: &str = "workspace_task_status";

#[derive(Clone, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(deny_unknown_fields)]
pub struct WorkspaceTaskRequest {
    pub host_id: i32,
    pub instance_id: String,
    pub project_id: i32,
    pub title: String,
    pub prompt: String,
    pub request_key: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct ListArgs {}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct StatusArgs {
    operation_id: String,
}

fn checked_text<'a>(value: &'a str, name: &str, max: usize) -> Result<&'a str, String> {
    let value = value.trim();
    if value.is_empty() || value.chars().count() > max {
        return Err(format!("`{name}` must have between 1 and {max} characters"));
    }
    Ok(value)
}

impl WorkspaceTaskRequest {
    fn checked(mut self) -> Result<Self, String> {
        if self.host_id <= 0 || self.project_id <= 0 {
            return Err("`host_id` and `project_id` must be positive integers".into());
        }
        self.instance_id = checked_text(&self.instance_id, "instance_id", 128)?.into();
        self.title = checked_text(&self.title, "title", 120)?.into();
        self.prompt = checked_text(&self.prompt, "prompt", 20_000)?.into();
        self.request_key = checked_text(&self.request_key, "request_key", 128)?.into();
        Ok(self)
    }

    fn subject(&self) -> String {
        format!(
            "confirm:workspace-task:{:x}",
            Sha256::digest(self.request_key.as_bytes())
        )
    }

    /// Check that the owner's stored connection still matches the card.
    pub(in crate::personal_agent) async fn accept(
        &self,
        engine: &Arc<PersonalAgentEngine>,
        config_revision: &str,
    ) -> Result<Value, String> {
        self.submit(engine, Some(config_revision)).await
    }

    async fn submit(
        &self,
        engine: &Arc<PersonalAgentEngine>,
        approved_revision: Option<&str>,
    ) -> Result<Value, String> {
        require_primary(engine).await?;
        let data = remote_work::submit(engine, self, approved_revision).await?;
        Ok(operation_data(data))
    }
}

// The outbox also serves the timeline UI, whose payload uses camelCase.
pub(in crate::personal_agent) fn operation_data(mut data: Value) -> Value {
    if let Some(obj) = data.as_object_mut() {
        for (from, to) in [
            ("operationId", "operation_id"),
            ("hostId", "host_id"),
            ("hostName", "host_name"),
            ("instanceId", "instance_id"),
            ("folderId", "project_id"),
            ("taskId", "task_id"),
            ("lastError", "last_error"),
            ("retryAt", "retry_at"),
        ] {
            if let Some(value) = obj.remove(from) {
                obj.insert(to.into(), value);
            }
        }
    }
    data
}

fn projects_data(mut data: Value) -> Value {
    if let Some(hosts) = data.get_mut("hosts").and_then(Value::as_array_mut) {
        for host in hosts.iter_mut().filter_map(Value::as_object_mut) {
            for (from, to) in [("hostId", "host_id"), ("instanceId", "instance_id")] {
                if let Some(value) = host.remove(from) {
                    host.insert(to.into(), value);
                }
            }
            if let Some(projects) = host.get_mut("projects").and_then(Value::as_array_mut) {
                for project in projects.iter_mut().filter_map(Value::as_object_mut) {
                    if let Some(id) = project.remove("id") {
                        project.insert("project_id".into(), id);
                    }
                }
            }
        }
    }
    data
}

async fn require_primary(engine: &PersonalAgentEngine) -> Result<(), String> {
    if engine
        .agent_row()
        .await
        .is_some_and(|row| row.kind == BotKind::Primary)
    {
        Ok(())
    } else {
        Err("workspace tools are available only to the primary assistant".into())
    }
}

pub(super) async fn answer(
    engine: &Arc<PersonalAgentEngine>,
    tool: &str,
    args: Value,
) -> ToolOutcome {
    async fn run(
        engine: &Arc<PersonalAgentEngine>,
        tool: &str,
        args: Value,
    ) -> Result<ToolOutcome, String> {
        require_primary(engine).await?;
        match tool {
            LIST => {
                let _: ListArgs = serde_json::from_value(args).map_err(|e| e.to_string())?;
                let data = projects_data(remote_work::projects(engine).await?);
                Ok(ToolOutcome::ok(data.to_string(), data))
            }
            DISPATCH => {
                let request: WorkspaceTaskRequest =
                    serde_json::from_value(args).map_err(|e| e.to_string())?;
                dispatch(engine, request.checked()?).await
            }
            STATUS => {
                let args: StatusArgs = serde_json::from_value(args).map_err(|e| e.to_string())?;
                let id = checked_text(&args.operation_id, "operation_id", 128)?;
                let data = operation_data(remote_work::status(engine, id).await?);
                Ok(ToolOutcome::ok(data.to_string(), data))
            }
            _ => unreachable!(),
        }
    }

    run(engine, tool, args)
        .await
        .unwrap_or_else(ToolOutcome::refused)
}

async fn dispatch(
    engine: &Arc<PersonalAgentEngine>,
    request: WorkspaceTaskRequest,
) -> Result<ToolOutcome, String> {
    let subject = request.subject();
    // A retry must see the first card, and replacing the primary must not
    // change who owns the card between looking it up and writing it.
    let _life = super::super::bots::PRIMARY_LIFE.lock().await;
    if let Some(card) = svc::notice_of_subject(
        &engine.db.conn,
        engine.bot().await,
        NoticeKind::Proposal,
        &subject,
    )
    .await
    .map_err(|e| e.to_string())?
    {
        let ProposalAction::WorkspaceTask {
            request: earlier, ..
        } = serde_json::from_str(&card.payload).map_err(|e| e.to_string())?
        else {
            return Err("the workspace task card is invalid".into());
        };
        if earlier != request {
            return Err("this request_key is already used for a different workspace task".into());
        }
        return match card.state {
            NoticeState::Dismissed => Ok(ToolOutcome::refused_with(
                format!("The owner declined workspace task card #{}.", card.id),
                json!({ "notice_id": card.id, "state": "declined", "earlier": true }),
            )),
            NoticeState::Acted => {
                let result = match card.timeline_id {
                    Some(id) => svc::get_row(&engine.db.conn, id)
                        .await
                        .map_err(|e| e.to_string())?
                        .and_then(|row| row.data)
                        .and_then(|data| serde_json::from_str::<Value>(&data).ok())
                        .and_then(|data| data.get("result").cloned())
                        .unwrap_or(Value::Null),
                    None => Value::Null,
                };
                Ok(ToolOutcome::ok(
                    format!("The owner approved workspace task card #{}. {result}", card.id),
                    result,
                ))
            }
            NoticeState::Unknown => Ok(ToolOutcome::ok(
                format!(
                    "Answering workspace task card #{} was interrupted. The owner can resume it on the same card.",
                    card.id
                ),
                json!({ "notice_id": card.id, "state": "unknown", "earlier": true }),
            )),
            NoticeState::Acting | NoticeState::Open => {
                Ok(Confirming { notice_id: card.id, earlier: true }.outcome("workspace task"))
            }
            _ => Ok(ToolOutcome::refused(format!(
                "Workspace task card #{} is closed.",
                card.id
            ))),
        };
    }

    if !engine.prefs().await.confirms(DispatchMode::Task) {
        let data = request.submit(engine, None).await?;
        return Ok(ToolOutcome::ok(
            format!("{data}\nWorkspace task results arrive as events."),
            data,
        ));
    }

    // A retry after the confirmation preference changed still refers to
    // the original, already authorized task.
    if let Some(existing) =
        remote_work::recorded(engine, engine.bot().await, &request, None).await?
    {
        let result = operation_data(existing);
        return Ok(ToolOutcome::ok(result.to_string(), result));
    }

    let host = remote_workspace_connection_service::get(&engine.db.conn, request.host_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("the workspace host is no longer configured; use workspace_project_list")?;
    // The approval card shows the exact, unambiguous target and the full prompt.
    let project = format!(
        "{} · #{} / {} / #{}",
        host.name, request.host_id, request.instance_id, request.project_id
    );
    let display = json!({
        "mode": "task",
        "project": project,
        "title": request.title,
        "prompt": request.prompt,
    });
    let title = request.title.clone();
    let id = engine
        .raise_proposal(
            ProposalAction::WorkspaceTask {
                request,
                config_revision: host.config_revision,
            },
            display,
            title,
            engine.current_batch().await,
            None,
            Some(subject),
            "confirm",
        )
        .await?;
    Ok(Confirming {
        notice_id: id,
        earlier: false,
    }
    .outcome("workspace task"))
}
