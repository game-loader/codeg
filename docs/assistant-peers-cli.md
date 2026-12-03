# 管理主助手的远程工作区

在运行主助手的服务器上，用 `codeg-server assistant-peer` 管理助手可派单的远程工作区。使用有权访问数据目录的系统账号，并把 `CODEG_DATA_DIR` 设为主助手服务器实际使用的目录。可从服务器启动日志的 `Data directory` 一行确认路径。Docker 部署可在运行主助手的容器内执行命令，向容器传递标准输入时使用 `docker exec -i`。

```bash
export CODEG_DATA_DIR=/path/to/owner-data
codeg-server assistant-peer --help
codeg-server assistant-peer list
codeg-server assistant-peer add "Build server" https://build.example.com < /run/secrets/build-token
```

命令打开已有的数据库。主助手服务器可以继续运行。命令不会启动监听端口或执行数据库迁移。如果目录由 `codeg-cli --standalone` 独占，需等它退出后再操作。

`list` 输出 JSON 数组。每个条目包含 `id`、`name`、`base_url`、`config_revision` 和 `has_headers`。新增、更新、删除成功时输出一个条目。输出省略令牌和自定义请求头。旧记录的 URL 若包含用户信息、查询参数或片段，`base_url` 显示为 `null`。

从列表中核对名称和 URL，再使用对应的稳定 ID。以下示例假定 ID 为 `42`。

```bash
# 改名，保留已保存的令牌与请求头
codeg-server assistant-peer update 42 "Build server EU" https://build.example.com

# 轮换令牌，保留请求头
codeg-server assistant-peer update 42 "Build server EU" https://build.example.com --token-stdin < /run/secrets/build-token-next

codeg-server assistant-peer remove 42
```

如果目标需要自定义请求头，`add` 或 `update` 可加 `--credentials-stdin`，从标准输入读取 UTF-8 JSON。下面是文件格式示例。

```json
{
  "token": "example-token",
  "headers": [{"name": "X-Proxy-Key", "value": "example-key"}]
}
```

命令通过管道或重定向接收密钥，输入在文件结束时读取完毕。注意将密钥文件置于受保护的目录。URL 使用 HTTP 或 HTTPS，可包含路径前缀，须省略用户信息、查询参数和片段。

更新同一 URL 时，省略 `headers` 会保留已保存的请求头，传入 `[]` 会清除它们。更换 URL 时必须从标准输入提供令牌。如果原连接有自定义请求头，还须通过 JSON 明确传入新请求头数组。更改 URL、令牌或请求头会更新配置修订号，单独改名保留原修订号。

删除连接或更改修订号会中止主助手对旧连接的任务追踪。如果任务已在远端启动，请在原服务器上查看或管理它。命令仅保存连接配置，目标可达性和身份由主助手在查询项目和派单时检查。
