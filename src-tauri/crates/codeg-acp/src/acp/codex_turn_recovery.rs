//! A Codex rollout can be complete while its ACP session/prompt never returns.
//! Silence triggers a read, never completion by itself. This future lives in
//! the prompt loop's select, so no detached timer can settle a subsequent turn.

use super::{
    emit_with_state, AcpEvent, AgentType, CodeBuddyLiveState, ConnectionStatus, ContentBlock,
    EventEmitter, PendingPermissions, SessionState,
};
use crate::acp::session_state::LiveContentBlock;
use crate::parsers::codex::CodexParser;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::RwLock;

pub(super) const QUIET: Duration = Duration::from_secs(30);
pub(super) const CONFIRM: Duration = Duration::from_secs(5);

#[derive(Clone)]
pub(super) struct Watch {
    history: Arc<CodexParser>,
    session: String,
    since_ms: u64,
    first_text: String,
}

impl Watch {
    pub(super) fn new(
        history: Option<Arc<CodexParser>>,
        session: &str,
        since_ms: u64,
        prompt: &[ContentBlock],
    ) -> Option<Self> {
        let first_text = prompt.iter().find_map(|block| match block {
            ContentBlock::Text(text) => Some(text.text.as_str()),
            _ => None,
        })?;
        // Slash commands can own multiple turns (review/plan/goal workflows).
        if first_text.trim().is_empty() || first_text.trim_start().starts_with('/') {
            return None;
        }
        Some(Self {
            history: history?,
            session: session.into(),
            since_ms,
            first_text: first_text.into(),
        })
    }

    async fn read(&self) -> Option<(String, String)> {
        let watch = self.clone();
        tokio::task::spawn_blocking(move || {
            watch
                .history
                .completed_prompt_since(&watch.session, watch.since_ms, &watch.first_text)
        })
        .await
        .ok()?
    }
}

fn can_retire(s: &SessionState) -> bool {
    s.status == ConnectionStatus::Prompting
        && s.turn_in_flight
        && !s.agent_initiated_turn
        && !s.disconnecting
        && !s.goal_active
        && s.pending_question.is_none()
        && s.pending_plan_approval.is_none()
        && s.pending_permission.is_none()
        && s.delegated_children.is_empty()
        && s.active_delegations.is_empty()
        && !s.has_active_background_work(chrono::Utc::now())
        && s.live_message
            .as_ref()
            .is_none_or(|live| live.turn_error.is_none())
}

pub(super) async fn check(
    watch: Option<&Watch>,
    state: &RwLock<SessionState>,
) -> Option<(String, String)> {
    let watch = watch?;
    loop {
        tokio::time::sleep(QUIET).await;
        if !can_retire(&*state.read().await) {
            continue;
        }
        let Some(done) = watch.read().await else {
            continue;
        };
        tokio::time::sleep(CONFIRM).await;
        if watch.read().await.as_ref() == Some(&done) {
            return Some(done);
        }
    }
}

/// The stream may have gone away before, during, or after the last message.
/// Send only its missing suffix, keeping earlier commentary separate.
fn missing_text(s: &SessionState, answer: &str) -> String {
    let Some(LiveContentBlock::Text {
        text,
        parent_tool_use_id: None,
    }) = s.live_message.as_ref().and_then(|live| live.content.last())
    else {
        return answer.into();
    };
    if text.trim_end().ends_with(answer.trim_end()) {
        return String::new();
    }
    let last = text.rsplit("\n\n").next().unwrap_or(text);
    answer
        .strip_prefix(text)
        .or_else(|| answer.strip_prefix(last))
        .map_or_else(|| format!("\n\n{answer}"), str::to_owned)
}

pub(super) async fn finish(
    state: &Arc<RwLock<SessionState>>,
    emitter: &EventEmitter,
    perms: &PendingPermissions,
    live: &CodeBuddyLiveState,
    session_id: &str,
    turn_id: &str,
    answer: &str,
) -> bool {
    // As in drain_permissions_then_emit, exclude permission admission through
    // TurnComplete. Never decline an actual request on the strength of a log.
    let queue = perms.lock().await;
    let text = {
        let mut s = state.write().await;
        if !queue.responders.is_empty()
            || !can_retire(&s)
            || s.external_id.as_deref().is_some_and(|id| id != session_id)
            || live
                .codex_subagent_launches
                .values()
                .any(|(id, _)| super::codex_launch_is_live(&s, id))
        {
            return false;
        }
        // Fence the next send BEFORE TurnComplete releases turn_in_flight.
        s.disconnecting = true;
        missing_text(&s, answer)
    };
    tracing::warn!(target: "codeg_lib::acp::connection", session_id, turn_id,
        "[ACP] Codex prompt response missing; recovered completed turn from rollout, retiring connection");
    if !text.is_empty() {
        emit_with_state(
            state,
            emitter,
            AcpEvent::ContentDelta {
                text,
                parent_tool_use_id: None,
            },
        )
        .await;
    }
    emit_with_state(
        state,
        emitter,
        AcpEvent::TurnComplete {
            origin: Default::default(),
            session_id: session_id.into(),
            stop_reason: "end_turn".into(),
            agent_type: AgentType::Codex.to_string(),
        },
    )
    .await;
    true
}
