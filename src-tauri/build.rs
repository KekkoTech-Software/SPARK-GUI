use std::fs;

fn extract_json_date(text: &str) -> Option<String> {
    let key_idx = text.find("\"date\"")?;
    let after_key = &text[key_idx + 6..];
    let colon_idx = after_key.find(':')?;
    let after_colon = after_key[colon_idx + 1..].trim_start();
    let rest = after_colon.strip_prefix('"')?;
    let end = rest.find('"')?;
    let value = rest[..end].trim();
    if value.len() == 10 && value.as_bytes()[4] == b'-' && value.as_bytes()[7] == b'-' {
        Some(value.to_string())
    } else {
        None
    }
}

fn main() {
    println!("cargo:rerun-if-changed=../package.json");
    let date = fs::read_to_string("../package.json")
        .ok()
        .and_then(|s| extract_json_date(&s))
        .unwrap_or_else(|| "2027-01-01".to_string());
    println!("cargo:rustc-env=SPARK_GUI_VERSION_DATE={date}");
    tauri_build::build()
}
