//! web4: browsers that open NEAR names (the web4 standard, github.com/vgrichina/web4) ask the
//! account's contract for its site. The bridge answers with its own site, so typing the
//! contract's name opens SABIR. Read only: it touches no state and no money.
use super::*;

/// The bridge's own site. Every path a web4 browser asks for is loaded from here.
pub const SITE: &str = "https://sabir.heylogram.com";
const MAX_PATH: usize = 200;

/// What a web4 browser asks for. Only the path is used; the page reads its own query string.
#[near(serializers = [json])]
pub struct Web4Request {
    pub path: String,
}

/// Where the browser loads the page from.
#[near(serializers = [json])]
#[serde(rename_all = "camelCase")]
pub struct Web4Response {
    pub body_url: String,
}

#[near]
impl Sabir {
    pub fn web4_get(&self, request: Web4Request) -> Web4Response {
        Web4Response { body_url: format!("{SITE}{}", plain_path(&request.path)) }
    }
}

/// A plain path is passed on as it is; anything else opens the front page.
fn plain_path(path: &str) -> &str {
    let plain = path.starts_with('/')
        && path.len() <= MAX_PATH
        && !path.contains("..")
        && !path.contains("//")
        && path.bytes().all(|b| b.is_ascii_alphanumeric() || b"/._-".contains(&b));
    if plain {
        path
    } else {
        "/"
    }
}
