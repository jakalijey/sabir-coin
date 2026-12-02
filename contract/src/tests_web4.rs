//! web4: typing the contract's name in a web4 browser opens the bridge's own site.
use super::*;
use crate::tests::{ctx, params, START};
use crate::web4::{Web4Request, SITE};
use near_sdk::serde_json::{self, json};

fn fresh() -> Sabir {
    ctx("deployer.testnet", START, 0);
    Sabir::new(params())
}

fn asked(c: &Sabir, path: &str) -> String {
    c.web4_get(Web4Request { path: path.to_string() }).body_url
}

#[test]
fn the_front_page_and_its_files_come_from_the_site() {
    let c = fresh();
    assert_eq!(asked(&c, "/"), format!("{SITE}/"));
    assert_eq!(asked(&c, "/privacy"), format!("{SITE}/privacy"));
    assert_eq!(asked(&c, "/vendor/wallet-selector.js"), format!("{SITE}/vendor/wallet-selector.js"));
    assert_eq!(asked(&c, "/icon-512.png"), format!("{SITE}/icon-512.png"));
}

#[test]
fn anything_but_a_plain_path_opens_the_front_page() {
    let c = fresh();
    for bad in ["", "x", "https://elsewhere.example/", "//elsewhere.example/", "/../etc", "/a/../b", "/a b", "/a?b=c", "/%2e%2e/x", "/@x"] {
        assert_eq!(asked(&c, bad), format!("{SITE}/"), "{bad:?}");
    }
    let long = format!("/{}", "a".repeat(300));
    assert_eq!(asked(&c, &long), format!("{SITE}/"));
}

#[test]
fn the_answer_has_the_shape_web4_browsers_read() {
    let c = fresh();
    let out = serde_json::to_value(c.web4_get(Web4Request { path: "/".into() })).unwrap();
    assert_eq!(out, json!({ "bodyUrl": format!("{SITE}/") }));
    // Browsers also send the query string and other fields; they are ignored.
    let req: Web4Request =
        serde_json::from_value(json!({ "path": "/terms", "query": { "fast": ["1"] }, "preloads": {} })).unwrap();
    assert_eq!(c.web4_get(req).body_url, format!("{SITE}/terms"));
}

#[test]
fn asking_changes_nothing() {
    let c = fresh();
    let before = serde_json::to_string(&c.get_state()).unwrap();
    asked(&c, "/");
    asked(&c, "/../x");
    assert_eq!(serde_json::to_string(&c.get_state()).unwrap(), before);
}
