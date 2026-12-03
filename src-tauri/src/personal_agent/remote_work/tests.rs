use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use axum::extract::State;
use axum::http::HeaderMap;
use axum::response::{IntoResponse, Response};
use axum::{routing::post, Json, Router};
use sea_orm::Database;

use super::*;
use crate::db::test_helpers::{fresh_disk_db, fresh_in_memory_db};
use crate::db::AppDatabase;
use crate::models::RemoteWorkspaceHeader;

const INSTANCE_ID: &str = "example-instance";
const TOKEN: &str = "peer-token";
const HEADER_SECRET: &str = "peer-header-secret";

#[derive(Default)]
struct Peer {
    submits: Mutex<Vec<Value>>,
    statuses: Mutex<Vec<Value>>,
    ready: AtomicBool,
    wrong_result: AtomicBool,
}

fn check_auth(headers: &HeaderMap) {
    assert_eq!(
        headers["authorization"].to_str().unwrap(),
        format!("Bearer {TOKEN}")
    );
    assert_eq!(headers["x-peer-access"].to_str().unwrap(), HEADER_SECRET);
}

async fn submit_peer(
    State(peer): State<Arc<Peer>>,
    headers: HeaderMap,
    Json(input): Json<Value>,
) -> Response {
    check_auth(&headers);
    if input["instanceId"] != INSTANCE_ID {
        return StatusCode::CONFLICT.into_response();
    }
    let mut submits = peer.submits.lock().unwrap();
    submits.push(input.clone());
    // The task was created, but the owner does not get an acknowledgement.
    if submits.len() == 1 {
        return (StatusCode::SERVICE_UNAVAILABLE, TOKEN).into_response();
    }
    Json(json!({
        "operationId": input["operationId"], "taskId": 17, "folderId": 23,
        "status": "running", "result": null,
    }))
    .into_response()
}

async fn status_peer(
    State(peer): State<Arc<Peer>>,
    headers: HeaderMap,
    Json(input): Json<Value>,
) -> Response {
    check_auth(&headers);
    if input["instanceId"] != INSTANCE_ID {
        return StatusCode::CONFLICT.into_response();
    }
    peer.statuses.lock().unwrap().push(input.clone());
    let ready = peer.ready.load(Ordering::SeqCst);
    let operation_id = if peer.wrong_result.load(Ordering::SeqCst) {
        json!(Uuid::new_v4().to_string())
    } else {
        input["operationId"].clone()
    };
    Json(json!({
        "operationId": operation_id, "taskId": 17, "folderId": 23,
        "status": if ready { "review" } else { "running" },
        "result": ready.then(|| format!("Tests passed. {HEADER_SECRET}")),
    }))
    .into_response()
}

async fn peer() -> (Arc<Peer>, String, tokio::task::JoinHandle<()>) {
    let state = Arc::new(Peer::default());
    let app = Router::new()
        .route(
            "/codeg/api/personal_agent_peer_projects",
            post(|headers: HeaderMap, Json(input): Json<Value>| async move {
                check_auth(&headers);
                assert_eq!(input, json!({}));
                Json(json!({
                    "instanceId": INSTANCE_ID,
                    "projects": [{ "id": 23, "name": "Project", "path": "/projects/one" }],
                }))
            }),
        )
        .route("/codeg/api/personal_agent_peer_submit", post(submit_peer))
        .route("/codeg/api/personal_agent_peer_status", post(status_peer))
        .with_state(state.clone());
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}/codeg", listener.local_addr().unwrap());
    let server = tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
    (state, url, server)
}

async fn save_primary(db: &AppDatabase) -> i32 {
    let agent = svc::AgentColumns {
        agent_type: "claude_code".into(),
        agent_options_json: "{}".into(),
        label_snapshot_json: "{}".into(),
    };
    svc::save_primary(
        &db.conn,
        svc::AgentWrite {
            brain: Some(agent.clone()),
            work: Some(agent),
            ..Default::default()
        },
    )
    .await
    .unwrap()
    .id
}

async fn save_connection(db: &AppDatabase, url: &str) -> i32 {
    connections::create(
        &db.conn,
        "Peer",
        url,
        TOKEN,
        &[RemoteWorkspaceHeader {
            name: "X-Peer-Access".into(),
            value: HEADER_SECRET.into(),
        }],
    )
    .await
    .unwrap()
    .id
}

fn test_client() -> Client {
    Client::builder().no_proxy().build().unwrap()
}

async fn task(engine: &PersonalAgentEngine, host_id: i32, instance_id: &str) -> Value {
    submit(engine, &request(host_id, instance_id, "intent-1"), None)
        .await
        .unwrap()
}

fn request(host_id: i32, instance_id: &str, request_key: &str) -> WorkspaceTaskRequest {
    WorkspaceTaskRequest {
        host_id,
        instance_id: instance_id.into(),
        project_id: 23,
        title: "Run tests".into(),
        prompt: "Run the suite".into(),
        request_key: request_key.into(),
    }
}

#[tokio::test]
async fn lost_ack_and_owner_restart_preserve_intent_and_deliver_delayed_result_once() {
    let dir = tempfile::tempdir().unwrap();
    let db = fresh_disk_db(dir.path()).await;
    let bot = save_primary(&db).await;
    let (peer, url, server) = peer().await;
    let host_id = save_connection(&db, &url).await;
    let engine = PersonalAgentEngine::new_for_test(db, dir.path().to_owned());
    let client = test_client();
    let now = Utc::now().timestamp() + 1;

    let found = projects(&engine).await.unwrap();
    assert_eq!(found["hosts"][0]["instanceId"], INSTANCE_ID);
    assert_eq!(found["hosts"][0]["projects"][0]["id"], 23);
    assert!(!found.to_string().contains(TOKEN));
    assert!(!found.to_string().contains(HEADER_SECRET));
    let (intent, duplicate) = tokio::join!(
        task(&engine, host_id, INSTANCE_ID),
        task(&engine, host_id, INSTANCE_ID),
    );
    let id = intent["operationId"].as_str().unwrap();
    assert_eq!(duplicate["operationId"], id);
    assert_eq!(intent["status"], "queued");
    assert!(peer.submits.lock().unwrap().is_empty());
    poll(&engine, &client, now).await.unwrap();
    let lost = status(&engine, id).await.unwrap();
    assert!(lost["taskId"].is_null());
    assert!(lost["lastError"].is_string());
    assert!(!lost.to_string().contains(TOKEN));
    poll(&engine, &client, now + 1).await.unwrap();
    assert_eq!(peer.submits.lock().unwrap().len(), 1);
    drop(engine);

    let db = AppDatabase {
        conn: Database::connect(format!("sqlite:{}", dir.path().join("source.db").display()))
            .await
            .unwrap(),
    };
    let engine = PersonalAgentEngine::new_for_test(db, dir.path().to_owned());
    assert_eq!(task(&engine, host_id, INSTANCE_ID).await["operationId"], id);
    poll(&engine, &client, now + 10).await.unwrap();
    {
        let submits = peer.submits.lock().unwrap();
        assert_eq!(submits.len(), 2);
        assert_eq!(submits[0], submits[1]);
        assert_eq!(submits[0]["operationId"], id);
        assert_eq!(submits[0]["folderId"], 23);
        assert_eq!(submits[0]["prompt"], "Run the suite");
    }
    assert_eq!(status(&engine, id).await.unwrap()["taskId"], 17);
    poll(&engine, &client, now + 15).await.unwrap();
    assert!(svc::pending_events(&engine.db.conn, bot)
        .await
        .unwrap()
        .is_empty());
    peer.ready.store(true, Ordering::SeqCst);
    poll(&engine, &client, now + 20).await.unwrap();
    assert_eq!(
        status(&engine, id).await.unwrap()["result"],
        "Tests passed. [redacted]"
    );

    // Simulate a crash after the event/timeline transaction and before the
    // outbox marked it delivered.
    operation::Entity::update_many()
        .col_expr(operation::Column::Reported, Expr::value(false))
        .exec(&engine.db.conn)
        .await
        .unwrap();
    poll(&engine, &client, now + 30).await.unwrap();
    let events = svc::pending_events(&engine.db.conn, bot).await.unwrap();
    assert_eq!(events.len(), 1);
    assert!(events[0].wake);
    assert!(events[0].summary.contains("Tests passed."));
    let cards = svc::result_rows_of_events(&engine.db.conn, &[events[0].id])
        .await
        .unwrap();
    assert_eq!(cards.len(), 1);
    let queries = peer.statuses.lock().unwrap();
    assert_eq!(queries.len(), 2);
    assert!(queries
        .iter()
        .all(|q| q == &json!({ "instanceId": INSTANCE_ID, "operationId": id })));
    server.abort();
}

#[tokio::test]
async fn replacing_connection_and_primary_cannot_retarget_or_receive_an_old_task() {
    let dir = tempfile::tempdir().unwrap();
    let db = fresh_in_memory_db().await;
    let original = save_primary(&db).await;
    let (peer, url, server) = peer().await;
    let host_id = save_connection(&db, &url).await;
    let engine = PersonalAgentEngine::new_for_test(db, dir.path().to_owned());
    let intent = task(&engine, host_id, INSTANCE_ID).await;
    let id = intent["operationId"].as_str().unwrap();
    engine
        .apply_settings(&[crate::personal_agent::prefs::SettingChange {
            key: "prefs.confirm_dispatch".into(),
            value: json!("always"),
        }])
        .await
        .unwrap();
    let held = crate::personal_agent::tools::call_for_test(
        &engine,
        "workspace_task_dispatch",
        json!(request(host_id, INSTANCE_ID, "second-intent")),
    )
    .await;
    let notice_id = held.data["notice_id"].as_i64().unwrap() as i32;
    assert!(svc::delete_primary(&engine.db.conn, original)
        .await
        .unwrap());
    let replacement = save_primary(&engine.db).await;
    assert_ne!(replacement, original);
    assert!(engine.act_on_notice(notice_id, "accept").await.is_err());
    assert!(recorded(
        &engine,
        replacement,
        &request(host_id, INSTANCE_ID, "second-intent"),
        None
    )
    .await
    .unwrap()
    .is_none());
    assert!(status(&engine, id).await.is_err());
    let worker = PersonalAgentEngine::new_for_bot_test(
        AppDatabase {
            conn: engine.db.conn.clone(),
        },
        dir.path().to_owned(),
        Some(replacement),
    );
    assert!(status(&worker, id).await.is_err());
    assert!(
        submit(&worker, &request(host_id, INSTANCE_ID, "intent-1"), None,)
            .await
            .is_err()
    );
    assert!(poll(&worker, &test_client(), Utc::now().timestamp())
        .await
        .is_err());

    connections::update(&engine.db.conn, host_id, "Peer", &url, "rotated-token", &[])
        .await
        .unwrap();
    poll(&engine, &test_client(), Utc::now().timestamp() + 1)
        .await
        .unwrap();
    assert!(peer.submits.lock().unwrap().is_empty());
    let events = svc::pending_events(&engine.db.conn, original)
        .await
        .unwrap();
    assert_eq!(events.len(), 1);
    assert!(!events[0].wake);
    assert!(events[0].summary.contains("credentials changed"));
    assert!(svc::pending_events(&engine.db.conn, replacement)
        .await
        .unwrap()
        .is_empty());
    server.abort();
}

#[tokio::test]
async fn different_instance_and_wrong_operation_are_rejected() {
    let dir = tempfile::tempdir().unwrap();
    let db = fresh_in_memory_db().await;
    let bot = save_primary(&db).await;
    let (peer, url, server) = peer().await;
    let host_id = save_connection(&db, &url).await;
    let engine = PersonalAgentEngine::new_for_test(db, dir.path().to_owned());
    let wrong = task(&engine, host_id, "different-instance").await;
    let client = test_client();
    let now = Utc::now().timestamp() + 1;
    poll(&engine, &client, now).await.unwrap();
    let rejected = status(&engine, wrong["operationId"].as_str().unwrap())
        .await
        .unwrap();
    assert!(rejected["lastError"]
        .as_str()
        .unwrap()
        .contains("instance ID"));
    assert_eq!(rejected["finished"], true);
    assert!(peer.submits.lock().unwrap().is_empty());

    let right = submit(&engine, &request(host_id, INSTANCE_ID, "intent-2"), None)
        .await
        .unwrap();
    let right_id = right["operationId"].as_str().unwrap();
    poll(&engine, &client, now + 5).await.unwrap();
    poll(&engine, &client, now + 15).await.unwrap();
    peer.ready.store(true, Ordering::SeqCst);
    peer.wrong_result.store(true, Ordering::SeqCst);
    poll(&engine, &client, now + 20).await.unwrap();
    let rejected = status(&engine, right_id).await.unwrap();
    assert!(rejected["lastError"]
        .as_str()
        .unwrap()
        .contains("different task"));
    assert!(rejected["result"].is_null());
    let events = svc::pending_events(&engine.db.conn, bot).await.unwrap();
    assert_eq!(events.len(), 2);
    assert!(events.iter().all(|e| !e.summary.contains("Tests passed.")));
    server.abort();
}
