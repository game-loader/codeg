//! The per-attachment upload cap. Split out of `web::handlers::files` (which
//! re-exports it) for the crate layering: `acp::prompt_hydration` and
//! `personal_agent::handoff` bound reads by it without reaching the HTTP
//! handlers.

/// Hard cap on a single uploaded attachment.
///
/// This is the user-facing attachment ceiling for web / remote-workspace mode,
/// and for a desktop paste with no file behind it (`store_attachment_bytes`);
/// oversize is rejected with a visible toast. It is sized to match the desktop
/// drag-drop image limit (`DRAG_DROP_IMAGE_MAX_BYTES`, 20 MB) so the same
/// screenshot attaches in every mode. Uploaded images are re-inlined into the
/// prompt server-side (`acp::prompt_hydration`), so this also bounds that
/// read-back. The handler streams to disk chunk-by-chunk, so raising the cap
/// does not change peak memory. The chunk-summing check inside the streaming
/// loop is the authoritative boundary; the route's `DefaultBodyLimit` (this
/// value + 64 KiB of multipart overhead, see `router.rs`) rejects grossly
/// oversized bodies before they stream.
///
/// Mirrored by `UPLOAD_MAX_BYTES` in `commands/remote_proxy.rs` and
/// `src/lib/api.ts` — keep the three in lockstep. The docs site also states
/// this cap (Storage limits,
/// <https://docs.codeg.app/getting-started/configuration#storage-limits>, in
/// English and Chinese); update it there whenever the value changes.
pub const UPLOAD_MAX_BYTES: u64 = 20 * 1024 * 1024;

pub const DEFAULT_UPLOAD_MAX_BYTES: u64 = UPLOAD_MAX_BYTES;
pub const UPLOAD_MAX_BYTES_ENV: &str = "CODEG_UPLOAD_MAX_BYTES";

/// Parse a positive byte size from `CODEG_UPLOAD_MAX_BYTES`.
///
/// Plain byte counts and binary-style suffixes are accepted, for example
/// `209715200`, `200M`, `200MB`, `200MiB`, `1G`, and `1GB`. Whitespace around
/// or between the number and suffix is ignored. A zero, negative value,
/// overflow, or unknown suffix is rejected so callers can fall back safely.
pub fn parse_upload_max_bytes(raw: Option<&str>) -> Result<u64, String> {
    let Some(raw) = raw else {
        return Ok(DEFAULT_UPLOAD_MAX_BYTES);
    };
    let normalized = raw.trim().to_ascii_uppercase();
    if normalized.is_empty() {
        return Ok(DEFAULT_UPLOAD_MAX_BYTES);
    }

    let suffixes = [
        ("KIB", 1024_u64),
        ("MIB", 1024_u64 * 1024),
        ("GIB", 1024_u64 * 1024 * 1024),
        ("KB", 1024_u64),
        ("MB", 1024_u64 * 1024),
        ("GB", 1024_u64 * 1024 * 1024),
        ("K", 1024_u64),
        ("M", 1024_u64 * 1024),
        ("G", 1024_u64 * 1024 * 1024),
        ("B", 1_u64),
        ("", 1_u64),
    ];
    let (number, multiplier) = suffixes
        .iter()
        .find_map(|(suffix, multiplier)| {
            normalized
                .strip_suffix(*suffix)
                .map(str::trim_end)
                .filter(|number| !number.is_empty())
                .map(|number| (number, *multiplier))
        })
        .ok_or_else(|| raw.trim().to_string())?;
    if !number.bytes().all(|b| b.is_ascii_digit()) {
        return Err(raw.trim().to_string());
    }
    let number = number.parse::<u64>().map_err(|_| raw.trim().to_string())?;
    if number == 0 {
        return Err(raw.trim().to_string());
    }
    number
        .checked_mul(multiplier)
        .filter(|bytes| *bytes > 0)
        .ok_or_else(|| raw.trim().to_string())
}

/// Effective per-file upload limit for the current server process.
///
/// The upstream fixed `UPLOAD_MAX_BYTES` constant is deliberately replaced by
/// this reader so deployments can raise the cap (`CODEG_UPLOAD_MAX_BYTES=200M`)
/// without a rebuild; the streaming handler and the route's body limit both
/// consult it.
pub fn upload_max_bytes() -> u64 {
    parse_upload_max_bytes(std::env::var(UPLOAD_MAX_BYTES_ENV).ok().as_deref())
        .unwrap_or(DEFAULT_UPLOAD_MAX_BYTES)
}
