use sea_orm::TransactionTrait;
use sea_orm_migration::prelude::*;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let db = manager.get_connection().begin().await?;
        db.execute_unprepared(
            "CREATE TABLE IF NOT EXISTS personal_agent_remote_work (
                operation_id TEXT PRIMARY KEY NOT NULL,
                bot_id INTEGER NOT NULL REFERENCES personal_agent(id),
                request_key TEXT NOT NULL,
                host_id INTEGER NOT NULL,
                host_name TEXT NOT NULL,
                config_revision TEXT NOT NULL,
                instance_id TEXT NOT NULL,
                folder_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                prompt TEXT NOT NULL,
                task_id INTEGER,
                status TEXT NOT NULL,
                result TEXT,
                last_error TEXT,
                failures INTEGER NOT NULL DEFAULT 0,
                version INTEGER NOT NULL DEFAULT 0,
                next_attempt_at INTEGER NOT NULL,
                finished BOOLEAN NOT NULL DEFAULT FALSE,
                reported BOOLEAN NOT NULL DEFAULT FALSE,
                UNIQUE (bot_id, request_key)
            )",
        )
        .await?;
        db.execute_unprepared(
            "CREATE INDEX IF NOT EXISTS idx_personal_agent_remote_work_due
             ON personal_agent_remote_work (next_attempt_at, operation_id) WHERE reported = FALSE",
        )
        .await?;
        db.commit().await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .get_connection()
            .execute_unprepared("DROP TABLE IF EXISTS personal_agent_remote_work")
            .await?;
        Ok(())
    }
}
