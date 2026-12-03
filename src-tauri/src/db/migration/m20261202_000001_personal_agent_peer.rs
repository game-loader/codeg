use sea_orm_migration::prelude::*;
use sea_orm_migration::sea_orm::{ConnectionTrait, DbBackend, Statement, TransactionTrait};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let txn = manager.get_connection().begin().await?;
        txn.execute_unprepared(
            "CREATE TABLE IF NOT EXISTS personal_agent_peer_identity (
                singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
                instance_id TEXT NOT NULL
            )",
        )
        .await?;
        txn.execute(Statement::from_sql_and_values(
            DbBackend::Sqlite,
            "INSERT INTO personal_agent_peer_identity (singleton, instance_id)
             VALUES (1, ?) ON CONFLICT (singleton) DO NOTHING",
            [uuid::Uuid::new_v4().to_string().into()],
        ))
        .await?;
        // Keep the receipt even if someone deletes the board card. The board
        // soft-deletes; the foreign key prevents recycling a referenced id.
        txn.execute_unprepared(
            "CREATE TABLE IF NOT EXISTS personal_agent_peer_receipt (
                operation_id TEXT PRIMARY KEY NOT NULL,
                request_hash TEXT NOT NULL,
                task_id INTEGER NOT NULL UNIQUE REFERENCES work_task(id)
            )",
        )
        .await?;
        txn.commit().await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let txn = manager.get_connection().begin().await?;
        txn.execute_unprepared("DROP TABLE IF EXISTS personal_agent_peer_receipt")
            .await?;
        txn.execute_unprepared("DROP TABLE IF EXISTS personal_agent_peer_identity")
            .await?;
        txn.commit().await
    }
}
