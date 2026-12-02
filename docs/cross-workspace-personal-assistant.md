# 跨工作区使用同一个个人助手

在官方 Codeg v0.50.2 中，同一服务里的多个项目已经可以共用一个主助手。分支的多主机窗口会随焦点切换助手所属的服务。本机和服务器各自使用独立的数据目录时，用户就会看到两套助手。[项目列表](https://github.com/spacering-net/codeg/blob/v0.50.2/src-tauri/src/personal_agent/tools.rs#L169) · [多主机窗口](../src/components/workspace/multi-host-workspace.tsx)

## 当前实现

- **身份和记忆**。每个数据库最多有一个有效主助手，还可以有多个工作助手。对话时间线保存在数据库里，主助手的默认工作目录是数据目录下的 `personal-agent/`。人设和记忆文件随这个目录保存。切换同一服务内的项目会继续使用这些数据。[数据库约束](https://github.com/spacering-net/codeg/blob/v0.50.2/src-tauri/src/db/migration/m20261125_000001_personal_agent.rs#L535) · [工作目录](https://github.com/spacering-net/codeg/blob/v0.50.2/src-tauri/src/personal_agent/workdir.rs#L398)
- **项目和派单**。`project_list` 列出当前数据库里的顶层普通项目，并标明哪些已打开、哪些正在关注。助手可以向同一数据库里的有效项目派单。处理 `dispatch` 时，引擎用自己的数据库连接解析 `project_id`，随后由这个服务执行。两台服务器各自的项目 7 可以是完全不同的仓库。[项目枚举](https://github.com/spacering-net/codeg/blob/v0.50.2/src-tauri/src/personal_agent/tools.rs#L169) · [派单校验](https://github.com/spacering-net/codeg/blob/v0.50.2/src-tauri/src/personal_agent/dispatch.rs#L581)
- **运行和回报**。持有任务引擎锁的进程运行该数据目录的助手。它使用本服务的连接管理器发起会话，订阅本服务的事件，按连接和助手归属回收结果。[引擎启动](https://github.com/spacering-net/codeg/blob/v0.50.2/src-tauri/src/personal_agent/host.rs#L109) · [事件路由](https://github.com/spacering-net/codeg/blob/v0.50.2/src-tauri/src/personal_agent/host.rs#L343)

## 建议的实现顺序

1. **先支持固定一个助手**。用户选择助手所在的服务器，所有工作区都通过该服务器的客户端发送消息、读取时间线和订阅更新。固定具体助手时保存其服务器和助手 UID，以便处理服务器离线或助手被删除。这样从 A 切到 B 可以继续同一段对话，仍由 A 保存记忆。在 B 中点开任务或引用文件时保留资源所属的主机。[工作区客户端](../src/contexts/backend-client-context.tsx) · [助手会话读取与订阅](../src/contexts/personal-agent-context.tsx)
2. **再支持到其他主机执行**。例如让 A 上的助手在 B 的项目里跑测试。向助手提供包含主机和项目的目标列表，复用 B 现有的任务创建、启动接口。A 记录一次派单的标识及 B 返回的任务编号，B 使用自己的凭据和工作树执行。问题、授权、取消和最终结果都沿这条记录返回。两台主机即使有相同的任务编号，也能各自处理正确的任务。[分支现有的项目目录](../src/lib/backend/project-catalog.ts) · [远端任务接口](https://github.com/spacering-net/codeg/blob/v0.50.2/src-tauri/src/web/handlers/work_task.rs#L291)

需要在桌面关闭后继续跟进时，跨机派单和状态恢复应由助手所在的常在线服务负责。若 B 已接受任务但回执丢失，A 重连后应能按同一操作标识查回该任务。第一步可以单独交付。第二步需要两台独立服务验证断线恢复和结果回传。
