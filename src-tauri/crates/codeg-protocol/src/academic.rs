//! Shared Zotero tool arguments and validation for the host and MCP companion.
use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

fn default_limit() -> usize {
    50
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CollectionQuery {
    #[serde(default)]
    pub query: String,
    #[serde(default)]
    pub offset: usize,
    #[serde(default = "default_limit")]
    pub limit: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ItemQuery {
    pub query: String,
    pub collection_key: Option<String>,
    #[serde(default)]
    pub offset: usize,
    #[serde(default = "default_limit")]
    pub limit: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PaperImport {
    pub identifier: String,
    pub collection_key: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "operation", content = "arguments", rename_all = "snake_case")]
pub enum AcademicToolRequest {
    ListCollections(CollectionQuery),
    SearchItems(ItemQuery),
    ImportPaper(PaperImport),
}

fn validate_key(key: &str) -> Result<(), String> {
    if key.len() != 8
        || !key
            .bytes()
            .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit())
    {
        return Err(
            "Use an existing eight-character collection key from zotero_list_collections".into(),
        );
    }
    Ok(())
}

impl AcademicToolRequest {
    pub fn validate(&self) -> Result<(), String> {
        let query = match self {
            Self::ListCollections(q) => Some((&q.query, q.limit, false)),
            Self::SearchItems(q) => {
                if let Some(key) = &q.collection_key {
                    validate_key(key)?;
                }
                Some((&q.query, q.limit, true))
            }
            Self::ImportPaper(q) => {
                validate_key(&q.collection_key)?;
                let id = q.identifier.trim();
                if id.is_empty() || id.chars().count() > 2048 {
                    return Err("identifier must contain 1-2048 characters".into());
                }
                let doi = id.strip_prefix("https://doi.org/").unwrap_or(id);
                if arxiv_id(id).is_none()
                    && !regex::Regex::new(r"^10\.\d{4,9}/\S+$")
                        .map_err(|e| e.to_string())?
                        .is_match(doi)
                {
                    return Err("Enter an arXiv identifier, arXiv URL, or DOI".into());
                }
                None
            }
        };
        if let Some((query, limit, required)) = query {
            if query.chars().count() > 512 || (required && query.trim().is_empty()) {
                return Err(
                    "query must be at most 512 characters and non-empty for item searches".into(),
                );
            }
            if !(1..=100).contains(&limit) {
                return Err("limit must be between 1 and 100".into());
            }
        }
        Ok(())
    }
}

pub fn parse_tool(name: &str, arguments: Value) -> Result<AcademicToolRequest, String> {
    let operation = match name {
        "zotero_list_collections" => "list_collections",
        "zotero_search_items" => "search_items",
        "zotero_import_paper" => "import_paper",
        _ => return Err("Unknown Zotero tool".into()),
    };
    let request: AcademicToolRequest = serde_json::from_value(json!({
        "operation": operation,
        "arguments": if arguments.is_null() { json!({}) } else { arguments },
    }))
    .map_err(|e| format!("Invalid Zotero tool arguments: {e}"))?;
    request.validate()?;
    Ok(request)
}

pub fn arxiv_id(value: &str) -> Option<String> {
    let value = value.trim();
    let candidate = if value.starts_with("https://") || value.starts_with("http://") {
        let url = url::Url::parse(value).ok()?;
        if !matches!(
            url.host_str(),
            Some("arxiv.org" | "www.arxiv.org" | "export.arxiv.org")
        ) || !url.username().is_empty()
            || url.password().is_some()
            || url.query().is_some()
            || url.fragment().is_some()
        {
            return None;
        }
        url.path()
            .strip_prefix("/abs/")
            .or_else(|| url.path().strip_prefix("/pdf/"))?
            .trim_end_matches(".pdf")
            .to_string()
    } else {
        value
            .strip_prefix("arXiv:")
            .or_else(|| value.strip_prefix("arxiv:"))
            .unwrap_or(value)
            .trim()
            .to_string()
    };
    let re = Regex::new(r"(?i)^(?:\d{4}\.\d{4,5}|[a-z][a-z.\-]+/\d{7})(?:v[1-9]\d*)?$").ok()?;
    re.is_match(&candidate).then_some(candidate)
}
