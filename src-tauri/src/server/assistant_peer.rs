//! Local administration of the assistant owner's saved workspace connections.

use std::io::{self, IsTerminal, Read, Write};
use std::path::{Path, PathBuf};
use std::process::ExitCode;
use std::time::Duration;

use codeg_lib::db::service::remote_workspace_connection_service as peers;
use codeg_lib::models::{RemoteWorkspaceConnectionInfo, RemoteWorkspaceHeader};
use codeg_lib::runtime_lock;
use sea_orm::sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sea_orm::{ConnectionTrait, DatabaseConnection, SqlxSqliteConnector};
use serde::Deserialize;
use serde_json::{json, Value};

const HELP: &str = "Usage: codeg-server assistant-peer <COMMAND>

  list
  add NAME URL [--token-stdin | --credentials-stdin]
  update ID NAME URL [--token-stdin | --credentials-stdin]
  remove ID

Set CODEG_DATA_DIR to the assistant owner's existing server data directory.
Read the stable ID from list. Results are JSON without credentials.

add reads a token from stdin. update keeps saved credentials by default.
Use --token-stdin to replace only the token, or --credentials-stdin to
read a JSON object with a token and optional headers (name/value pairs).
Changing the URL requires a token from stdin and an explicit headers
array if the connection already has headers. Supply [] to clear headers.
Use a pipe or redirect a secret file for commands that read stdin.";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum StdinFormat {
    Token,
    Json,
}

#[derive(Debug, PartialEq, Eq)]
enum Command<'a> {
    Help,
    List,
    Add(&'a str, &'a str, StdinFormat),
    Update(i32, &'a str, &'a str, Option<StdinFormat>),
    Remove(i32),
}

impl<'a> Command<'a> {
    fn parse(args: &'a [String]) -> Result<Self, &'static str> {
        let args: Vec<&str> = args.iter().map(String::as_str).collect();
        match args.as_slice() {
            []
            | ["--help" | "-h" | "help"]
            | ["list" | "add" | "update" | "remove", "--help" | "-h"] => Ok(Self::Help),
            ["list"] => Ok(Self::List),
            ["add", name, url] | ["add", name, url, "--token-stdin"] => {
                Ok(Self::Add(name, url, StdinFormat::Token))
            }
            ["add", name, url, "--credentials-stdin"] => {
                Ok(Self::Add(name, url, StdinFormat::Json))
            }
            ["update", id, name, url] => Ok(Self::Update(peer_id(id)?, name, url, None)),
            ["update", id, name, url, "--token-stdin"] => Ok(Self::Update(
                peer_id(id)?,
                name,
                url,
                Some(StdinFormat::Token),
            )),
            ["update", id, name, url, "--credentials-stdin"] => Ok(Self::Update(
                peer_id(id)?,
                name,
                url,
                Some(StdinFormat::Json),
            )),
            ["remove", id] => Ok(Self::Remove(peer_id(id)?)),
            _ => Err("Invalid arguments. See codeg-server assistant-peer --help."),
        }
    }

    fn stdin_format(&self) -> Option<StdinFormat> {
        match self {
            Self::Add(_, _, format) => Some(*format),
            Self::Update(_, _, _, format) => *format,
            _ => None,
        }
    }
}

fn peer_id(input: &str) -> Result<i32, &'static str> {
    input
        .parse::<i32>()
        .ok()
        .filter(|id| *id > 0)
        .ok_or("Use the positive numeric ID shown by assistant-peer list.")
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Credentials {
    token: String,
    headers: Option<Vec<RemoteWorkspaceHeader>>,
}

fn read_credentials(format: StdinFormat, reader: impl Read) -> Result<Credentials, String> {
    const LIMIT: u64 = 64 * 1024;
    let mut input = String::new();
    reader
        .take(LIMIT + 1)
        .read_to_string(&mut input)
        .map_err(|_| "Could not read UTF-8 credentials from stdin.")?;
    if input.len() as u64 > LIMIT {
        return Err("Credentials on stdin exceed 64 KiB.".into());
    }
    let mut credentials = match format {
        StdinFormat::Token => Credentials {
            token: input,
            headers: None,
        },
        StdinFormat::Json => {
            serde_json::from_str(&input).map_err(|_| "Invalid credentials JSON on stdin.")?
        }
    };
    let token = credentials.token.trim();
    if token.is_empty() || !token.bytes().all(|b| b.is_ascii_graphic()) {
        return Err("Supply one nonempty bearer token without internal whitespace.".into());
    }
    credentials.token = token.to_owned();
    if let Some(headers) = &credentials.headers {
        peers::validate_headers(headers)
            .map_err(|_| "Invalid or reserved custom header in credentials JSON.")?;
    }
    Ok(credentials)
}

fn checked_url(raw: &str) -> Result<String, String> {
    let normalized = peers::normalize_base_url(raw).map_err(|e| e.to_string())?;
    let url = reqwest::Url::parse(&normalized).map_err(|_| "Invalid workspace URL.")?;
    if !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
        || normalized.chars().any(char::is_control)
    {
        return Err("Use a server base URL without user info, a query or a fragment.".into());
    }
    Ok(normalized)
}

fn summary(peer: RemoteWorkspaceConnectionInfo) -> Value {
    json!({
        "id": peer.id,
        "name": peer.name,
        // Older settings writers may have accepted a URL with embedded secrets.
        "base_url": checked_url(&peer.base_url).ok(),
        "config_revision": peer.config_revision,
        "has_headers": !peer.headers.is_empty(),
    })
}

fn db_path(data_dir: &Path) -> PathBuf {
    // Match db::database_file_name, including desktop-enabled debug builds.
    data_dir.join(if cfg!(all(debug_assertions, feature = "tauri-runtime")) {
        "codeg-dev.db"
    } else {
        "codeg.db"
    })
}

async fn open_existing(path: &Path, read_only: bool) -> Result<DatabaseConnection, String> {
    let options = SqliteConnectOptions::new()
        .filename(path)
        .create_if_missing(false)
        .read_only(read_only)
        .busy_timeout(Duration::from_secs(5));
    let pool = SqlitePoolOptions::new()
        // The service takes a DatabaseConnection, so every statement of our
        // explicit transaction must reuse this one physical connection.
        .max_connections(1)
        .max_lifetime(None)
        .idle_timeout(None)
        .test_before_acquire(false)
        .acquire_timeout(Duration::from_secs(10))
        .connect_with(options)
        .await
        .map_err(|e| format!("Could not open {}: {e}", path.display()))?;
    Ok(SqlxSqliteConnector::from_sqlx_sqlite_pool(pool))
}

pub(super) fn run(args: &[String]) -> ExitCode {
    let command = match Command::parse(args) {
        Ok(Command::Help) => {
            println!("{HELP}");
            return ExitCode::SUCCESS;
        }
        Ok(command) => command,
        Err(err) => {
            eprintln!("assistant-peer: {err}");
            return ExitCode::from(2);
        }
    };
    match run_local(command) {
        Ok(()) => ExitCode::SUCCESS,
        Err(err) => {
            eprintln!("assistant-peer: {err}");
            ExitCode::FAILURE
        }
    }
}

fn run_local(command: Command<'_>) -> Result<(), String> {
    let data_dir = std::env::var_os("CODEG_DATA_DIR")
        .filter(|dir| !dir.is_empty())
        .ok_or("Set CODEG_DATA_DIR to the assistant owner's existing server data directory.")?;
    let data_dir = codeg_lib::git_credential::absolutize(Path::new(&data_dir));
    let path = db_path(&data_dir);
    if !path.is_file() {
        return Err(format!("No existing Codeg database at {}.", path.display()));
    }
    let credentials = if let Some(format) = command.stdin_format() {
        let stdin = io::stdin();
        if stdin.is_terminal() {
            return Err("Pipe credentials into stdin or redirect a secret file.".into());
        }
        Some(read_credentials(format, stdin.lock())?)
    } else {
        None
    };
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .map_err(|e| e.to_string())?;
    let result = runtime.block_on(execute(&data_dir, command, credentials))?;
    let mut stdout = io::stdout().lock();
    writeln!(stdout, "{result}").map_err(|e| format!("Could not write command result: {e}"))
}

async fn execute(
    data_dir: &Path,
    command: Command<'_>,
    credentials: Option<Credentials>,
) -> Result<Value, String> {
    // A normal running owner shares this lock. A private --standalone
    // server must retain exclusive use of its directory.
    let _lock = runtime_lock::try_shared(data_dir)
        .map_err(|e| format!("Could not lock {}: {e}", data_dir.display()))?
        .ok_or("The data directory is in exclusive use by a standalone server.")?;
    let read_only = command == Command::List;
    let conn = open_existing(&db_path(data_dir), read_only).await?;
    let result = if read_only {
        peers::list(&conn)
            .await
            .map(|items| Value::Array(items.into_iter().map(summary).collect()))
            .map_err(|e| e.to_string())
    } else {
        // Read the saved credentials and apply the change under one SQLite
        // writer lock so another CLI cannot overwrite a concurrent rotation.
        write(&conn, command, credentials).await
    };
    let _ = conn.close().await;
    result
}

async fn write(
    conn: &DatabaseConnection,
    command: Command<'_>,
    credentials: Option<Credentials>,
) -> Result<Value, String> {
    conn.execute_unprepared("BEGIN IMMEDIATE")
        .await
        .map_err(|e| e.to_string())?;
    let result = change(conn, command, credentials).await;
    if result.is_ok() {
        conn.execute_unprepared("COMMIT")
            .await
            .map_err(|e| e.to_string())?;
    } else {
        let _ = conn.execute_unprepared("ROLLBACK").await;
    }
    result
}

async fn change(
    conn: &DatabaseConnection,
    command: Command<'_>,
    credentials: Option<Credentials>,
) -> Result<Value, String> {
    match command {
        Command::Add(name, url, _) => {
            let credentials = credentials.ok_or("A token is required on stdin.")?;
            let url = checked_url(url)?;
            peers::create(
                conn,
                name,
                &url,
                &credentials.token,
                credentials.headers.as_deref().unwrap_or_default(),
            )
            .await
            .map(summary)
            .map_err(|e| e.detail.unwrap_or(e.message))
        }
        Command::Update(id, name, url, _) => {
            let url = checked_url(url)?;
            let saved = get_peer(conn, id).await?;
            let moved = peers::normalize_base_url(&saved.base_url).ok().as_ref() != Some(&url);
            if moved && credentials.is_none() {
                return Err("Changing the URL requires a token from stdin.".into());
            }
            let replacement_headers = credentials.as_ref().and_then(|c| c.headers.as_deref());
            if moved && !saved.headers.is_empty() && replacement_headers.is_none() {
                return Err(
                    "Changing this URL requires --credentials-stdin with an explicit headers array."
                        .into(),
                );
            }
            let token = credentials
                .as_ref()
                .map_or(saved.token.as_str(), |c| &c.token);
            peers::update(
                conn,
                id,
                name,
                &url,
                token,
                replacement_headers.unwrap_or(&saved.headers),
            )
            .await
            .map(summary)
            .map_err(|e| e.detail.unwrap_or(e.message))
        }
        Command::Remove(id) => {
            let saved = get_peer(conn, id).await?;
            peers::delete(conn, id).await.map_err(|e| e.to_string())?;
            Ok(summary(saved))
        }
        Command::Help | Command::List => unreachable!("Only mutations take a write transaction"),
    }
}

async fn get_peer(
    conn: &DatabaseConnection,
    id: i32,
) -> Result<RemoteWorkspaceConnectionInfo, String> {
    peers::get(conn, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Peer {id} was not found. Check CODEG_DATA_DIR and list."))
}

#[cfg(test)]
mod tests {
    use super::*;
    use codeg_lib::db::entities::remote_workspace_connection;
    use sea_orm::{ConnectOptions, Database, DbBackend, Schema};

    #[test]
    fn peer_cli_arguments() {
        let parse = |args: &[&str]| {
            let owned = args.iter().map(|s| (*s).to_owned()).collect::<Vec<_>>();
            Command::parse(&owned).map(|command| command.stdin_format())
        };
        assert_eq!(
            parse(&["add", "Build", "https://build.example"]),
            Ok(Some(StdinFormat::Token))
        );
        assert_eq!(
            parse(&["update", "1", "Build", "https://build.example"]),
            Ok(None)
        );
        assert_eq!(
            parse(&[
                "update",
                "1",
                "Build",
                "https://build.example",
                "--credentials-stdin"
            ]),
            Ok(Some(StdinFormat::Json))
        );
        assert!(parse(&["add", "Build", "https://build.example", "inline-secret"]).is_err());
        assert!(parse(&["remove", "-1"]).is_err());
    }

    #[test]
    fn peer_cli_checks_credentials_and_urls() {
        assert_eq!(
            read_credentials(StdinFormat::Token, &b"fake-token\r\n"[..])
                .unwrap()
                .token,
            "fake-token"
        );
        for input in ["", "one\ntwo", "token with spaces"] {
            assert!(read_credentials(StdinFormat::Token, input.as_bytes()).is_err());
        }
        let reserved = br#"{"token":"fake-token","headers":[{"name":"Authorization","value":"secret-header"}]}"#;
        assert!(read_credentials(StdinFormat::Json, &reserved[..]).is_err());
        for url in [
            "https://user:secret@build.example",
            "https://build.example?token=secret",
            "https://build.example/#secret",
            "file:///etc/passwd",
        ] {
            assert!(checked_url(url).is_err());
        }
    }

    #[tokio::test]
    async fn peer_cli_shares_owner_db_and_preserves_credentials() {
        let dir = tempfile::tempdir().unwrap();
        let data_dir = dir.path();
        let lock = runtime_lock::try_shared(data_dir).unwrap().unwrap();
        assert!(open_existing(&db_path(data_dir), false).await.is_err());
        assert!(!db_path(data_dir).exists());
        let db_url = format!(
            "sqlite:{}?mode=rwc",
            urlencoding::encode(&db_path(data_dir).to_string_lossy())
        );
        let owner = Database::connect(ConnectOptions::new(db_url))
            .await
            .unwrap();
        owner
            .execute_unprepared("PRAGMA journal_mode = WAL")
            .await
            .unwrap();
        let table = Schema::new(DbBackend::Sqlite)
            .create_table_from_entity(remote_workspace_connection::Entity);
        owner
            .execute(DbBackend::Sqlite.build(&table))
            .await
            .unwrap();

        let url = "https://build.example";
        let changed_url = "https://other.example";
        let credentials =
            br#"{"token":"fake-token","headers":[{"name":"X-Proxy-Key","value":"fake-header"}]}"#;
        let created = execute(
            data_dir,
            Command::Add("Build", url, StdinFormat::Json),
            Some(read_credentials(StdinFormat::Json, &credentials[..]).unwrap()),
        )
        .await
        .unwrap();
        let id = i32::try_from(created["id"].as_i64().unwrap()).unwrap();
        let list = execute(data_dir, Command::List, None).await.unwrap();
        assert_eq!(list, json!([created]));
        for secret in ["fake-token", "fake-header", "X-Proxy-Key"] {
            assert!(!list.to_string().contains(secret));
        }

        let renamed = execute(data_dir, Command::Update(id, "Renamed", url, None), None)
            .await
            .unwrap();
        assert_eq!(renamed["config_revision"], created["config_revision"]);
        let saved = get_peer(&owner, id).await.unwrap();
        assert_eq!(saved.token, "fake-token");
        assert_eq!(saved.headers[0].value, "fake-header");

        let rotated = || read_credentials(StdinFormat::Token, &b"rotated-token"[..]).unwrap();
        assert!(execute(
            data_dir,
            Command::Update(
                id,
                "Wrong destination",
                changed_url,
                Some(StdinFormat::Token)
            ),
            Some(rotated()),
        )
        .await
        .is_err());
        assert_eq!(get_peer(&owner, id).await.unwrap().base_url, url);
        let updated = execute(
            data_dir,
            Command::Update(id, "Renamed", url, Some(StdinFormat::Token)),
            Some(rotated()),
        )
        .await
        .unwrap();
        assert_ne!(updated["config_revision"], created["config_revision"]);
        let saved = get_peer(&owner, id).await.unwrap();
        assert_eq!(saved.token, "rotated-token");
        assert_eq!(saved.headers[0].value, "fake-header");

        let changed = execute(
            data_dir,
            Command::Update(id, "Other server", changed_url, Some(StdinFormat::Json)),
            Some(
                read_credentials(
                    StdinFormat::Json,
                    &br#"{"token":"other-token","headers":[]}"#[..],
                )
                .unwrap(),
            ),
        )
        .await
        .unwrap();
        assert_ne!(changed["config_revision"], updated["config_revision"]);
        assert_eq!(changed["has_headers"], false);
        assert_eq!(
            execute(data_dir, Command::Remove(id), None).await.unwrap(),
            changed
        );
        assert!(execute(data_dir, Command::Remove(id), None).await.is_err());
        assert_eq!(
            execute(data_dir, Command::List, None).await.unwrap(),
            json!([])
        );
        owner.close().await.unwrap();
        drop(lock);
        let _exclusive = runtime_lock::try_exclusive(data_dir).unwrap().unwrap();
        assert!(execute(data_dir, Command::List, None).await.is_err());
    }
}
