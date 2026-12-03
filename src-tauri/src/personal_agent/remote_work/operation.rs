use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, Eq, DeriveEntityModel)]
#[sea_orm(table_name = "personal_agent_remote_work")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub operation_id: String,
    pub bot_id: i32,
    pub request_key: String,
    pub host_id: i32,
    pub host_name: String,
    pub config_revision: String,
    pub instance_id: String,
    pub folder_id: i32,
    pub title: String,
    pub prompt: String,
    pub task_id: Option<i32>,
    pub status: String,
    pub result: Option<String>,
    pub last_error: Option<String>,
    pub failures: i32,
    pub version: i32,
    pub next_attempt_at: i64,
    pub finished: bool,
    pub reported: bool,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
