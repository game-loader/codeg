//! Authenticated execution-side protocol for a personal assistant on another server.

use std::sync::Arc;

use axum::{extract::Extension, Json};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::app_error::AppCommandError;
use crate::app_state::AppState;
use crate::db::entities::work_task::{self, WorkTaskStatus};
use crate::db::error::DbError;
use crate::db::service::work_task_service as tasks;
use crate::personal_agent::projects as local_projects;
use crate::web::event_bridge::{emit_event, WorkTaskChange, WORK_TASK_CHANGED_EVENT};

#[derive(Deserialize)]
pub(crate) struct ProjectsRequest {}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ProjectsResponse {
    instance_id: String,
    projects: Vec<Project>,
}

#[derive(Serialize)]
struct Project {
    id: i32,
    name: String,
    path: String,
}

pub(crate) async fn projects(
    Extension(state): Extension<Arc<AppState>>,
    Json(_): Json<ProjectsRequest>,
) -> Result<Json<ProjectsResponse>, AppCommandError> {
    let conn = &state.db.conn;
    let instance_id = tasks::peer_instance_id(conn).await.map_err(peer_error)?;
    let projects = local_projects::eligible_in(conn)
        .await
        .map_err(DbError::from)
        .map_err(peer_error)?
        .into_iter()
        .map(|folder| Project {
            id: folder.id,
            name: local_projects::project_name(&folder),
            path: folder.path,
        })
        .collect();
    Ok(Json(ProjectsResponse {
        instance_id,
        projects,
    }))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct SubmitRequest {
    instance_id: String,
    operation_id: String,
    folder_id: i32,
    title: String,
    prompt: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct StatusRequest {
    instance_id: String,
    operation_id: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Snapshot {
    operation_id: String,
    task_id: i32,
    folder_id: i32,
    status: &'static str,
    result: Option<String>,
}

impl Snapshot {
    fn of(operation_id: String, task: work_task::Model) -> Self {
        let (status, result) = match task.status {
            WorkTaskStatus::Failed => (
                task.status,
                task.last_error
                    .or(task.failure_reason)
                    .or(task.result_summary),
            ),
            WorkTaskStatus::Done | WorkTaskStatus::Canceled => {
                (task.status, task.result_summary.or(task.last_error))
            }
            _ if task.deleted_at.is_some() => (
                WorkTaskStatus::Canceled,
                Some("Task deleted on the execution server".into()),
            ),
            _ => (task.status, task.result_summary.or(task.last_error)),
        };
        Self {
            operation_id,
            task_id: task.id,
            folder_id: task.folder_id,
            status: tasks::status_str(status),
            result: result.map(crate::personal_agent::remote_work::result_excerpt),
        }
    }
}

pub(crate) async fn submit(
    Extension(state): Extension<Arc<AppState>>,
    Json(request): Json<SubmitRequest>,
) -> Result<Json<Snapshot>, AppCommandError> {
    let operation_id = parse_operation_id(&request.operation_id)?;
    let (task, created) = tasks::submit_peer_task(
        &state.db.conn,
        &request.instance_id,
        &operation_id,
        request.folder_id,
        request.title,
        request.prompt,
    )
    .await
    .map_err(peer_error)?;
    if created {
        emit_event(
            &state.emitter,
            WORK_TASK_CHANGED_EVENT,
            WorkTaskChange::Upsert { id: task.id },
        );
    }
    Ok(Json(Snapshot::of(operation_id, task)))
}

pub(crate) async fn status(
    Extension(state): Extension<Arc<AppState>>,
    Json(request): Json<StatusRequest>,
) -> Result<Json<Snapshot>, AppCommandError> {
    let operation_id = parse_operation_id(&request.operation_id)?;
    let task = tasks::peer_task_status(&state.db.conn, &request.instance_id, &operation_id)
        .await
        .map_err(peer_error)?;
    Ok(Json(Snapshot::of(operation_id, task)))
}

fn parse_operation_id(raw: &str) -> Result<String, AppCommandError> {
    Uuid::parse_str(raw)
        .map(|id| id.to_string())
        .map_err(|_| AppCommandError::invalid_input("operationId must be a UUID"))
}

fn peer_error(err: DbError) -> AppCommandError {
    match err {
        DbError::Validation(message) => AppCommandError::invalid_input(message),
        DbError::Conflict(message) => AppCommandError::already_exists(message),
        DbError::NotFound(message) => AppCommandError::not_found(message),
        other => other.into(),
    }
}

#[cfg(test)]
mod tests {
    use chrono::Utc;
    use sea_orm::{Database, DatabaseConnection};

    use super::*;
    use crate::db::service::folder_service;
    use crate::db::test_helpers::{
        fresh_disk_db, fresh_in_memory_db, seed_conversation, seed_folder,
    };
    use crate::models::{AgentType, WorkTaskMergeState};

    async fn submit_task(
        db: &DatabaseConnection,
        instance: &str,
        operation: &str,
        folder: i32,
        title: &str,
    ) -> Result<(work_task::Model, bool), DbError> {
        tasks::submit_peer_task(
            db,
            instance,
            operation,
            folder,
            title.into(),
            "Run tests".into(),
        )
        .await
    }

    #[tokio::test]
    async fn concurrent_resends_share_one_durable_receipt_and_one_start() {
        let dir = tempfile::tempdir().unwrap();
        let db = fresh_disk_db(dir.path()).await;
        let url = format!("sqlite:{}", dir.path().join("source.db").display());
        let other_connection = Database::connect(&url).await.unwrap();
        let instance = tasks::peer_instance_id(&db.conn).await.unwrap();
        let operation = Uuid::new_v4().to_string();
        let folder = seed_folder(&db, "/tmp/peer-work").await;
        let (first, second) = tokio::join!(
            submit_task(&db.conn, &instance, &operation, folder, "Test peer"),
            submit_task(
                &other_connection,
                &instance,
                &operation,
                folder,
                "Test peer"
            ),
        );
        let (first, first_created) = first.unwrap();
        let (second, second_created) = second.unwrap();
        assert_eq!(first.id, second.id);
        assert_ne!(first_created, second_created);
        assert_eq!(tasks::list(&db.conn, Some(folder)).await.unwrap().len(), 1);
        let conflict =
            submit_task(&db.conn, &instance, &operation, folder, "Different request").await;
        assert!(matches!(conflict, Err(DbError::Conflict(_))));

        db.conn.close().await.unwrap();
        other_connection.close().await.unwrap();
        let reopened = Database::connect(&url).await.unwrap();
        assert_eq!(tasks::peer_instance_id(&reopened).await.unwrap(), instance);
        assert_eq!(
            tasks::boot_reconcile_interrupted(&reopened).await.unwrap(),
            0
        );
        assert_eq!(
            tasks::claim_due_scheduled(&reopened, Utc::now())
                .await
                .unwrap(),
            vec![(first.id, folder)],
        );
        assert!(tasks::claim_due_scheduled(&reopened, Utc::now())
            .await
            .unwrap()
            .is_empty());
        let (replay, created) = submit_task(&reopened, &instance, &operation, folder, "Test peer")
            .await
            .unwrap();
        assert!(!created);
        assert_eq!(replay.status, WorkTaskStatus::Queued);
        assert_eq!(replay.run_seq, 1);

        assert!(tasks::cancel(&reopened, first.id, None).await.unwrap());
        let replay = submit_task(&reopened, &instance, &operation, folder, "Test peer")
            .await
            .unwrap()
            .0;
        assert_eq!(replay.status, WorkTaskStatus::Canceled);
        assert!(
            tasks::requeue_canceled(&reopened, first.id, None, &[], false, false)
                .await
                .unwrap()
        );
        let (replay, created) = submit_task(&reopened, &instance, &operation, folder, "Test peer")
            .await
            .unwrap();
        assert!(!created);
        assert_eq!(replay.status, WorkTaskStatus::Todo);
        assert_eq!(replay.run_seq, 1);
        assert_eq!(replay.scheduled_at, None);

        assert!(
            tasks::soft_delete(&reopened, first.id, WorkTaskStatus::Todo)
                .await
                .unwrap()
        );
        let (replay, created) = submit_task(&reopened, &instance, &operation, folder, "Test peer")
            .await
            .unwrap();
        assert!(!created);
        assert_eq!(replay.id, first.id);
        assert_eq!(Snapshot::of(operation, replay).status, "canceled");
    }

    #[tokio::test]
    async fn rejects_the_wrong_database_even_if_its_project_id_matches() {
        let first = fresh_in_memory_db().await;
        let second = fresh_in_memory_db().await;
        let first_instance = tasks::peer_instance_id(&first.conn).await.unwrap();
        let second_instance = tasks::peer_instance_id(&second.conn).await.unwrap();
        let operation = Uuid::new_v4().to_string();
        let folder = seed_folder(&first, "/tmp/peer-first").await;
        assert_eq!(seed_folder(&second, "/tmp/peer-second").await, folder);
        assert_ne!(first_instance, second_instance);
        submit_task(
            &second.conn,
            &second_instance,
            &operation,
            folder,
            "Test peer",
        )
        .await
        .unwrap();
        let submit = submit_task(
            &second.conn,
            &first_instance,
            &operation,
            folder,
            "Test peer",
        )
        .await;
        let status = tasks::peer_task_status(&second.conn, &first_instance, &operation).await;
        assert!(matches!(submit, Err(DbError::Conflict(_))));
        assert!(matches!(status, Err(DbError::Conflict(_))));
    }

    #[tokio::test]
    async fn requires_an_open_regular_root_project_for_a_new_task() {
        let db = fresh_in_memory_db().await;
        let conn = &db.conn;
        let instance = tasks::peer_instance_id(conn).await.unwrap();
        let operation = Uuid::new_v4().to_string();
        let root = seed_folder(&db, "/tmp/peer-root").await;
        let child = folder_service::add_folder_with_parent(conn, "/tmp/peer-child", Some(root))
            .await
            .unwrap()
            .id;
        let hidden = folder_service::ensure_personal_folder(conn, "/tmp/peer-personal")
            .await
            .unwrap()
            .id;
        folder_service::set_folder_open(conn, hidden, true)
            .await
            .unwrap();
        folder_service::set_folder_open(conn, root, false)
            .await
            .unwrap();
        for folder in [root, child, hidden] {
            let result = submit_task(conn, &instance, &operation, folder, "Test peer").await;
            assert!(matches!(result, Err(DbError::NotFound(_))));
        }
        assert!(local_projects::eligible_in(conn).await.unwrap().is_empty());
        folder_service::set_folder_open(conn, root, true)
            .await
            .unwrap();
        assert!(
            submit_task(conn, &instance, &operation, root, "Test peer")
                .await
                .unwrap()
                .1
        );
    }

    #[tokio::test]
    async fn long_reports_fit_on_the_wire_without_changing_the_task_result() {
        let db = fresh_in_memory_db().await;
        let folder = seed_folder(&db, "/tmp/peer-long-report").await;
        let instance = tasks::peer_instance_id(&db.conn).await.unwrap();
        let operation = Uuid::new_v4().to_string();
        let (mut task, _) = submit_task(&db.conn, &instance, &operation, folder, "Read logs")
            .await
            .unwrap();
        let full = "日志\n".repeat(50_000);
        task.result_summary = Some(full.clone());
        task.status = WorkTaskStatus::Review;
        let snapshot = Snapshot::of(operation, task);
        let excerpt = snapshot.result.unwrap();
        assert!(excerpt.len() <= 16 * 1024);
        assert!(full.starts_with(excerpt.strip_suffix('…').unwrap()));
    }

    #[tokio::test]
    async fn reports_review_and_failure_and_keeps_the_receiving_boards_merge_policy() {
        let db = fresh_in_memory_db().await;
        let conn = &db.conn;
        let instance = tasks::peer_instance_id(conn).await.unwrap();
        let review_op = Uuid::new_v4().to_string();
        let fail_op = Uuid::new_v4().to_string();
        let folder = seed_folder(&db, "/tmp/peer-review").await;
        let conversation = seed_conversation(&db, folder, AgentType::ClaudeCode).await;
        let (review, _) = submit_task(conn, &instance, &review_op, folder, "Review task")
            .await
            .unwrap();
        let (fail, _) = submit_task(conn, &instance, &fail_op, folder, "Failing task")
            .await
            .unwrap();
        assert_eq!(
            tasks::claim_due_scheduled(conn, Utc::now())
                .await
                .unwrap()
                .len(),
            2
        );
        assert!(tasks::begin_setup(conn, review.id, 1).await.unwrap());
        assert!(
            tasks::mark_running(conn, review.id, 1, conversation, "test-connection")
                .await
                .unwrap()
        );
        assert!(tasks::settle_review(
            conn,
            review.id,
            1,
            Some("Tests passed".into()),
            Some((1, 2, 3))
        )
        .await
        .unwrap());
        assert!(tasks::fail(
            conn,
            fail.id,
            &[WorkTaskStatus::Queued],
            Some(1),
            "setup_error",
            Some("Agent unavailable".into())
        )
        .await
        .unwrap());

        let snapshot =
            |operation: String, task| serde_json::to_value(Snapshot::of(operation, task)).unwrap();
        assert_eq!(
            snapshot(
                review_op.clone(),
                tasks::peer_task_status(conn, &instance, &review_op)
                    .await
                    .unwrap()
            ),
            serde_json::json!({"operationId": review_op, "taskId": review.id, "folderId": folder,
                "status": "review", "result": "Tests passed"}),
        );
        let failed = snapshot(
            fail_op.clone(),
            tasks::peer_task_status(conn, &instance, &fail_op)
                .await
                .unwrap(),
        );
        assert_eq!(failed["status"], "failed");
        assert_eq!(failed["result"], "Agent unavailable");

        let merge = WorkTaskMergeState::default();
        assert!(tasks::begin_merge(conn, review.id, &merge, 1, true, None)
            .await
            .unwrap()
            .is_some());
    }
}
