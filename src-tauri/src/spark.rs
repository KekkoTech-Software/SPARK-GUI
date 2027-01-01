// SPDX-License-Identifier: GPL-2.0-only
// Copyright (c) 2026 KekkoTech Software

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::env;
use std::fs;
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter};

static NEXT_TASK_ID: AtomicU64 = AtomicU64::new(1);
const LOG_TAIL_BYTES: usize = 64 * 1024;
const SPARK_RELEASE_API: &str = "https://api.github.com/repos/KekkoTech-Software/SPARK/releases/tags";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SparkInfo {
    pub found: bool,
    pub path: Option<String>,
    pub version: Option<String>,
    pub version_date: Option<String>,
    pub supports_json: bool,
    pub os: String,
    pub arch: String,
    pub gui_version: String,
    pub gui_version_date: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AutoupdateChange {
    pub id: String,
    pub enabled: bool,
    pub beta: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ProductItem {
    pub id: String,
    pub name: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub source: String,
    pub installed: Option<String>,
    pub latest: Option<String>,
    pub status: String,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ProductList {
    pub spark_version: Option<String>,
    pub beta: bool,
    pub products: Vec<ProductItem>,
    pub used_json: bool,
    pub warnings: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct VersionEntry {
    pub version: String,
    pub prerelease: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct VersionsResponse {
    pub id: String,
    pub name: String,
    pub installed: Option<String>,
    pub versions: Vec<VersionEntry>,
    pub used_json: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ProductSetting {
    pub id: String,
    pub name: String,
    pub autoupdate: bool,
    pub beta: bool,
    pub takes_password: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SettingsSnapshot {
    pub autorun: bool,
    pub interval_minutes: u64,
    pub log_path: String,
    pub log_exists: bool,
    pub products: Vec<ProductSetting>,
    pub used_json: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TaskHandle {
    pub task_id: u64,
    pub label: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct OutputEvent {
    task_id: u64,
    stream: &'static str,
    line: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct TaskEvent {
    task_id: u64,
    label: String,
    state: &'static str,
    exit_code: Option<i32>,
    error: Option<String>,
}

struct BusyGuard(Arc<AtomicBool>);

impl Drop for BusyGuard {
    fn drop(&mut self) {
        self.0.store(false, Ordering::SeqCst);
    }
}

pub fn empty_info() -> SparkInfo {
    SparkInfo {
        found: false,
        path: None,
        version: None,
        version_date: None,
        supports_json: false,
        os: env::consts::OS.to_string(),
        arch: env::consts::ARCH.to_string(),
        gui_version: env!("CARGO_PKG_VERSION").to_string(),
        gui_version_date: env!("SPARK_GUI_VERSION_DATE").to_string(),
    }
}

fn app_cache_dir() -> PathBuf {
    if cfg!(windows) {
        let base = env::var_os("LOCALAPPDATA")
            .map(PathBuf::from)
            .unwrap_or_else(user_home);
        base.join("SPARK-GUI-cache")
    } else if cfg!(target_os = "macos") {
        user_home().join("Library/Caches/tech.kekko.spark-gui")
    } else {
        user_home().join(".cache/kts-spark-gui")
    }
}

fn format_utc_date(secs: u64) -> String {
    let days = (secs / 86_400) as i64;
    // Howard Hinnant's civil-from-days algorithm.
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = y + i64::from(month <= 2);
    format!("{year:04}-{month:02}-{day:02}")
}

fn is_iso_date(text: &str) -> bool {
    let b = text.as_bytes();
    b.len() == 10
        && b[4] == b'-'
        && b[7] == b'-'
        && b.iter()
            .enumerate()
            .all(|(i, c)| i == 4 || i == 7 || c.is_ascii_digit())
}

fn extract_published_date(json_text: &str) -> Option<String> {
    let v: serde_json::Value = serde_json::from_str(json_text).ok()?;
    let raw = v["published_at"].as_str()?;
    let date = raw.get(..10)?;
    is_iso_date(date).then(|| date.to_string())
}

fn spark_version_date(bin: &Path, version: &str) -> Option<String> {
    if validate_version(version).is_ok() {
        let cache_file = app_cache_dir().join(format!("spark-date-{version}"));
        if let Ok(cached) = fs::read_to_string(&cache_file) {
            let trimmed = cached.trim();
            if is_iso_date(trimmed) {
                return Some(trimmed.to_string());
            }
        }
        let url = format!("{SPARK_RELEASE_API}/v{version}");
        let mut cmd = Command::new("curl");
        cmd.args([
            "-fsSL",
            "--proto",
            "=https",
            "--proto-redir",
            "=https",
            "--connect-timeout",
            "5",
            "--max-time",
            "8",
            "-A",
            concat!("spark-gui/", env!("CARGO_PKG_VERSION")),
        ]);
        let token = env::var("GITHUB_TOKEN").ok().filter(|t| !t.is_empty());
        if token.is_some() {
            cmd.args(["-H", "@-"]).stdin(Stdio::piped());
        } else {
            cmd.stdin(Stdio::null());
        }
        cmd.arg(&url).stdout(Stdio::piped()).stderr(Stdio::null());
        #[cfg(windows)]
        {
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            std::os::windows::process::CommandExt::creation_flags(&mut cmd, CREATE_NO_WINDOW);
        }
        if let Ok(mut child) = cmd.spawn() {
            if let (Some(tok), Some(mut stdin)) = (token, child.stdin.take()) {
                let _ = writeln!(stdin, "Authorization: Bearer {tok}");
            }
            if let Ok(out) = child.wait_with_output()
                && out.status.success()
                && let Some(date) = extract_published_date(&String::from_utf8_lossy(&out.stdout))
            {
                let _ = fs::create_dir_all(app_cache_dir());
                let _ = fs::write(&cache_file, &date);
                return Some(date);
            }
        }
    }
    // Offline fallback: binary modification date (UTC).
    let modified = fs::metadata(bin).ok()?.modified().ok()?;
    let secs = modified
        .duration_since(UNIX_EPOCH)
        .unwrap_or_else(|_| SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default())
        .as_secs();
    Some(format_utc_date(secs))
}

fn user_home() -> PathBuf {
    let key = if cfg!(windows) { "USERPROFILE" } else { "HOME" };
    PathBuf::from(env::var_os(key).unwrap_or_default())
}

fn default_log_path() -> PathBuf {
    if cfg!(windows) {
        let base = env::var_os("LOCALAPPDATA")
            .map(PathBuf::from)
            .unwrap_or_else(user_home);
        base.join("SPARK-cache").join("autorun.log")
    } else if cfg!(target_os = "macos") {
        user_home().join("Library/Caches/kts-spark/autorun.log")
    } else {
        user_home().join(".cache/kts-spark/autorun.log")
    }
}

fn extra_bin_dirs() -> Vec<PathBuf> {
    let home = user_home();
    if cfg!(windows) {
        let mut dirs = Vec::new();
        if let Some(local) = env::var_os("LOCALAPPDATA") {
            dirs.push(PathBuf::from(local).join("Programs").join("SPARK"));
        }
        dirs.push(home.join(".cargo").join("bin"));
        dirs
    } else {
        vec![
            home.join(".local/bin"),
            home.join(".cargo/bin"),
            PathBuf::from("/opt/homebrew/bin"),
            PathBuf::from("/usr/local/bin"),
        ]
    }
}

fn augmented_path() -> std::ffi::OsString {
    let mut parts: Vec<PathBuf> = extra_bin_dirs();
    if let Some(current) = env::var_os("PATH") {
        parts.extend(env::split_paths(&current));
    }
    env::join_paths(parts).unwrap_or_else(|_| env::var_os("PATH").unwrap_or_default())
}

pub fn find_spark() -> Option<PathBuf> {
    let exe_name = if cfg!(windows) { "spark.exe" } else { "spark" };
    // Check explicit well-known install locations first (crucial for macOS GUI apps).
    for dir in extra_bin_dirs() {
        let candidate = dir.join(exe_name);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    if let Some(path_var) = env::var_os("PATH") {
        for dir in env::split_paths(&path_var) {
            let candidate = dir.join(exe_name);
            if candidate.is_file() {
                return Some(candidate);
            }
        }
    }
    None
}

fn spark_command(bin: &Path) -> Command {
    let mut cmd = Command::new(bin);
    cmd.env("NO_COLOR", "1");
    cmd.env("PATH", augmented_path());
    cmd.stdin(Stdio::null());
    #[cfg(windows)]
    {
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        std::os::windows::process::CommandExt::creation_flags(&mut cmd, CREATE_NO_WINDOW);
    }
    cmd
}

fn require_spark() -> Result<PathBuf, String> {
    find_spark().ok_or_else(|| "SPARK CLI is not installed".to_string())
}

pub fn validate_product_id(id: &str) -> Result<(), String> {
    let ok = !id.is_empty()
        && id.starts_with(|c: char| c.is_ascii_lowercase() || c.is_ascii_digit())
        && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-');
    if ok {
        Ok(())
    } else {
        Err(format!("Invalid product id: {id}"))
    }
}

pub fn validate_version(version: &str) -> Result<(), String> {
    let v = version.trim();
    let ok = !v.is_empty()
        && !v.starts_with('-')
        && v.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '+'));
    if ok {
        Ok(())
    } else {
        Err(format!("Invalid version: {version}"))
    }
}

fn version_at_least(found: &str, min_major: u64, min_minor: u64) -> bool {
    let clean = found.trim().trim_start_matches(['v', 'V']);
    let core = clean.split(['-', '+']).next().unwrap_or(clean);
    let mut parts = core.split('.');
    let major = parts.next().and_then(|s| s.parse::<u64>().ok()).unwrap_or(0);
    let minor = parts.next().and_then(|s| s.parse::<u64>().ok()).unwrap_or(0);
    (major, minor) >= (min_major, min_minor)
}

pub fn spark_info() -> SparkInfo {
    let mut info = empty_info();
    let Some(bin) = find_spark() else {
        return info;
    };
    info.found = true;
    info.path = Some(bin.to_string_lossy().into_owned());
    if let Ok(out) = spark_command(&bin).arg("--version").output()
        && out.status.success()
    {
        let text = String::from_utf8_lossy(&out.stdout);
        let ver = text
            .trim()
            .strip_prefix("spark ")
            .unwrap_or_else(|| text.trim())
            .to_string();
        if !ver.is_empty() {
            info.supports_json = version_at_least(&ver, 0, 6);
            info.version_date = spark_version_date(&bin, &ver);
            info.version = Some(ver);
        }
    }
    info
}

fn humanize_name(id: &str) -> String {
    if id == "spark" {
        return "SPARK".to_string();
    }
    if id == "spark-gui" {
        return "SPARK GUI".to_string();
    }
    id.split('-')
        .map(|part| {
            let mut chars = part.chars();
            match chars.next() {
                Some(first) => format!("{}{}", first.to_ascii_uppercase(), chars.as_str()),
                None => String::new(),
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

fn infer_kind(id: &str) -> &'static str {
    if id == "spark" {
        "spark"
    } else if id == "arianna" {
        "crate"
    } else {
        "app"
    }
}

fn parse_list_json(stdout: &str, used_beta: bool) -> Result<ProductList, String> {
    let v: serde_json::Value =
        serde_json::from_str(stdout.trim()).map_err(|e| format!("Invalid JSON: {e}"))?;
    let arr = v["products"]
        .as_array()
        .ok_or_else(|| "Missing products array in JSON".to_string())?;
    let mut products = Vec::with_capacity(arr.len());
    let mut warnings = Vec::new();
    for item in arr {
        let id = item["id"].as_str().unwrap_or_default().to_string();
        let name = item["name"]
            .as_str()
            .map(ToString::to_string)
            .unwrap_or_else(|| humanize_name(&id));
        let kind = item["type"].as_str().unwrap_or_else(|| infer_kind(&id)).to_string();
        let source = item["source"].as_str().unwrap_or_default().to_string();
        let installed = item["installed"].as_str().map(ToString::to_string);
        let latest = item["latest"].as_str().map(ToString::to_string);
        let status = item["status"].as_str().unwrap_or("error").to_string();
        let error = item["error"].as_str().map(ToString::to_string);
        if let Some(ref e) = error {
            warnings.push(format!("{name}: {e}"));
        }
        products.push(ProductItem {
            id,
            name,
            kind,
            source,
            installed,
            latest,
            status,
            error,
        });
    }
    Ok(ProductList {
        spark_version: v["spark_version"].as_str().map(ToString::to_string),
        beta: v["beta"].as_bool().unwrap_or(used_beta),
        products,
        used_json: true,
        warnings,
    })
}

fn parse_list_table(stdout: &str, stderr: &str, used_beta: bool) -> Result<ProductList, String> {
    let mut products = Vec::new();
    for line in stdout.lines() {
        if !line.contains('│') {
            continue;
        }
        let cols: Vec<&str> = line.split('│').map(str::trim).filter(|s| !s.is_empty()).collect();
        if cols.len() < 4 || cols[0] == "PRODUCT" {
            continue;
        }
        let id = cols[0].to_string();
        let installed = (cols[1] != "-").then(|| cols[1].to_string());
        let latest = (cols[2] != "-").then(|| cols[2].to_string());
        let raw_status = cols[3];
        let status = if raw_status.contains("update available") {
            "update_available"
        } else if raw_status.contains("up to date") {
            "up_to_date"
        } else if raw_status.contains("not installed") {
            "not_installed"
        } else {
            "error"
        }
        .to_string();
        products.push(ProductItem {
            name: humanize_name(&id),
            kind: infer_kind(&id).to_string(),
            source: String::new(),
            id,
            installed,
            latest,
            status,
            error: None,
        });
    }
    if products.is_empty() {
        let msg = stderr.trim();
        return Err(if msg.is_empty() {
            "Could not read products from SPARK CLI".to_string()
        } else {
            msg.to_string()
        });
    }
    let warnings = stderr
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty())
        .map(ToString::to_string)
        .collect();
    Ok(ProductList {
        spark_version: None,
        beta: used_beta,
        products,
        used_json: false,
        warnings,
    })
}

fn is_unknown_json_flag(stderr: &str) -> bool {
    let s = stderr.to_ascii_lowercase();
    s.contains("unknown option") || s.contains("invalid command")
}

pub fn list_products(beta: bool, refresh: bool) -> Result<ProductList, String> {
    let bin = require_spark()?;
    let mut args = vec!["list", "--json"];
    if beta {
        args.push("--beta");
    }
    if refresh {
        args.push("--refresh");
    }
    let out = spark_command(&bin)
        .args(&args)
        .output()
        .map_err(|e| format!("Failed to run spark: {e}"))?;
    let stdout = String::from_utf8_lossy(&out.stdout);
    let stderr = String::from_utf8_lossy(&out.stderr);
    if !stdout.trim().is_empty()
        && let Ok(parsed) = parse_list_json(&stdout, beta)
    {
        return Ok(parsed);
    }
    if !is_unknown_json_flag(&stderr) && !out.status.success() && stdout.trim().is_empty() {
        return Err(stderr.trim().to_string());
    }
    // Fallback for SPARK v0.5.x without --json.
    let mut fb_args = vec!["list"];
    if beta {
        fb_args.push("--beta");
    }
    if refresh {
        fb_args.push("--refresh");
    }
    let fb = spark_command(&bin)
        .args(&fb_args)
        .output()
        .map_err(|e| format!("Failed to run spark: {e}"))?;
    parse_list_table(
        &String::from_utf8_lossy(&fb.stdout),
        &String::from_utf8_lossy(&fb.stderr),
        beta,
    )
}

fn parse_versions_json(stdout: &str) -> Result<VersionsResponse, String> {
    let v: serde_json::Value =
        serde_json::from_str(stdout.trim()).map_err(|e| format!("Invalid JSON: {e}"))?;
    let id = v["id"].as_str().unwrap_or_default().to_string();
    let name = v["name"]
        .as_str()
        .map(ToString::to_string)
        .unwrap_or_else(|| humanize_name(&id));
    let installed = v["installed"].as_str().map(ToString::to_string);
    let versions = v["versions"]
        .as_array()
        .ok_or_else(|| "Missing versions array".to_string())?
        .iter()
        .filter_map(|e| {
            let ver = e["version"].as_str()?.to_string();
            let pre = e["prerelease"].as_bool().unwrap_or_else(|| ver.contains('-'));
            Some(VersionEntry {
                version: ver,
                prerelease: pre,
            })
        })
        .collect();
    Ok(VersionsResponse {
        id,
        name,
        installed,
        versions,
        used_json: true,
    })
}

fn parse_versions_text(id: &str, stdout: &str) -> VersionsResponse {
    let versions = stdout
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty())
        .map(|l| VersionEntry {
            version: l.to_string(),
            prerelease: l.contains('-'),
        })
        .collect();
    VersionsResponse {
        id: id.to_string(),
        name: humanize_name(id),
        installed: None,
        versions,
        used_json: false,
    }
}

pub fn list_versions(id: &str, refresh: bool) -> Result<VersionsResponse, String> {
    validate_product_id(id)?;
    let bin = require_spark()?;
    let mut args = vec!["versions", id, "--json"];
    if refresh {
        args.push("--refresh");
    }
    let out = spark_command(&bin)
        .args(&args)
        .output()
        .map_err(|e| format!("Failed to run spark: {e}"))?;
    let stdout = String::from_utf8_lossy(&out.stdout);
    let stderr = String::from_utf8_lossy(&out.stderr);
    if out.status.success()
        && let Ok(parsed) = parse_versions_json(&stdout)
    {
        return Ok(parsed);
    }
    if !is_unknown_json_flag(&stderr) && !out.status.success() {
        return Err(stderr.trim().to_string());
    }
    let mut fb_args = vec!["versions", id];
    if refresh {
        fb_args.push("--refresh");
    }
    let fb = spark_command(&bin)
        .args(&fb_args)
        .output()
        .map_err(|e| format!("Failed to run spark: {e}"))?;
    if !fb.status.success() {
        return Err(String::from_utf8_lossy(&fb.stderr).trim().to_string());
    }
    Ok(parse_versions_text(id, &String::from_utf8_lossy(&fb.stdout)))
}

fn parse_settings_json(stdout: &str) -> Result<SettingsSnapshot, String> {
    let v: serde_json::Value =
        serde_json::from_str(stdout.trim()).map_err(|e| format!("Invalid JSON: {e}"))?;
    let products = v["products"]
        .as_array()
        .ok_or_else(|| "Missing products array".to_string())?
        .iter()
        .map(|p| {
            let id = p["id"].as_str().unwrap_or_default().to_string();
            ProductSetting {
                name: p["name"]
                    .as_str()
                    .map(ToString::to_string)
                    .unwrap_or_else(|| humanize_name(&id)),
                id,
                autoupdate: p["autoupdate"].as_bool().unwrap_or(false),
                beta: p["beta"].as_bool().unwrap_or(false),
                takes_password: p["takes_password"].as_bool().unwrap_or(false),
            }
        })
        .collect();
    let default_log = default_log_path();
    let log_path = v["log_path"]
        .as_str()
        .map(ToString::to_string)
        .unwrap_or_else(|| default_log.to_string_lossy().into_owned());
    let log_exists = v["log_exists"]
        .as_bool()
        .unwrap_or_else(|| Path::new(&log_path).exists());
    Ok(SettingsSnapshot {
        autorun: v["autorun"].as_bool().unwrap_or(false),
        interval_minutes: v["interval_minutes"].as_u64().unwrap_or(30),
        log_path,
        log_exists,
        products,
        used_json: true,
    })
}

fn parse_settings_table(stdout: &str) -> Result<SettingsSnapshot, String> {
    let mut autorun = false;
    let mut products = Vec::new();
    let mut log_path = default_log_path().to_string_lossy().into_owned();
    let mut seen: BTreeMap<String, usize> = BTreeMap::new();

    for line in stdout.lines() {
        if let Some(idx) = line.find("Background log:") {
            let p = line[idx + "Background log:".len()..].trim();
            if !p.is_empty() {
                log_path = p.to_string();
            }
            continue;
        }
        if !line.contains('│') {
            continue;
        }
        let cols: Vec<&str> = line.split('│').map(str::trim).filter(|s| !s.is_empty()).collect();
        if cols.len() < 2 || cols[0] == "SETTING" {
            continue;
        }
        let key = cols[0];
        let val = cols[1];
        if key.starts_with("autorun") {
            autorun = val.starts_with("on");
        } else if let Some(id) = key.strip_prefix("autoupdate ") {
            let id = id.trim().to_string();
            let autoupdate = val.starts_with("on");
            let beta = val.contains("beta");
            if !seen.contains_key(&id) {
                seen.insert(id.clone(), products.len());
                products.push(ProductSetting {
                    name: humanize_name(&id),
                    id,
                    autoupdate,
                    beta,
                    takes_password: false,
                });
            }
        }
    }
    if products.is_empty() && !stdout.contains("autorun") {
        return Err("Could not read settings from SPARK CLI".to_string());
    }
    let log_exists = Path::new(&log_path).exists();
    Ok(SettingsSnapshot {
        autorun,
        interval_minutes: 30,
        log_path,
        log_exists,
        products,
        used_json: false,
    })
}

pub fn get_settings() -> Result<SettingsSnapshot, String> {
    let bin = require_spark()?;
    let out = spark_command(&bin)
        .args(["settings", "--json"])
        .output()
        .map_err(|e| format!("Failed to run spark: {e}"))?;
    let stdout = String::from_utf8_lossy(&out.stdout);
    let stderr = String::from_utf8_lossy(&out.stderr);
    if out.status.success()
        && let Ok(parsed) = parse_settings_json(&stdout)
    {
        return Ok(parsed);
    }
    if !is_unknown_json_flag(&stderr) && !out.status.success() {
        return Err(stderr.trim().to_string());
    }
    let fb = spark_command(&bin)
        .arg("settings")
        .output()
        .map_err(|e| format!("Failed to run spark: {e}"))?;
    if !fb.status.success() {
        return Err(String::from_utf8_lossy(&fb.stderr).trim().to_string());
    }
    parse_settings_table(&String::from_utf8_lossy(&fb.stdout))
}

pub fn read_autorun_log() -> Result<String, String> {
    let path = get_settings()
        .map(|s| PathBuf::from(s.log_path))
        .unwrap_or_else(|_| default_log_path());
    if !path.exists() {
        return Ok(String::new());
    }
    let bytes = fs::read(&path).map_err(|e| format!("Cannot read log: {e}"))?;
    let slice = if bytes.len() > LOG_TAIL_BYTES {
        &bytes[bytes.len() - LOG_TAIL_BYTES..]
    } else {
        &bytes[..]
    };
    Ok(String::from_utf8_lossy(slice).into_owned())
}

pub fn apply_settings_batch(
    busy: Arc<AtomicBool>,
    autorun: Option<bool>,
    updates: Vec<AutoupdateChange>,
) -> Result<(), String> {
    let bin = require_spark()?;
    if busy
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return Err("Another SPARK operation is already running".to_string());
    }
    let _guard = BusyGuard(busy);

    if let Some(on) = autorun {
        let flag = if on {
            "--autorun-true"
        } else {
            "--autorun-false"
        };
        let out = spark_command(&bin)
            .args(["settings", flag])
            .output()
            .map_err(|e| format!("Failed to run spark: {e}"))?;
        if !out.status.success() {
            let err = String::from_utf8_lossy(&out.stderr);
            return Err(err.trim().to_string());
        }
    }

    for item in updates {
        validate_product_id(&item.id)?;
        let mut args = vec!["settings".to_string(), item.id];
        if item.enabled {
            args.push("--autoupdate".to_string());
            if item.beta {
                args.push("--beta".to_string());
            }
        } else {
            args.push("--autoupdate-false".to_string());
        }
        let out = spark_command(&bin)
            .args(&args)
            .output()
            .map_err(|e| format!("Failed to run spark: {e}"))?;
        if !out.status.success() {
            let err = String::from_utf8_lossy(&out.stderr);
            return Err(err.trim().to_string());
        }
    }
    Ok(())
}

pub fn spawn_task(
    app: AppHandle,
    busy: Arc<AtomicBool>,
    args: Vec<String>,
    label: String,
) -> Result<TaskHandle, String> {
    let bin = require_spark()?;
    if busy
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return Err("Another SPARK operation is already running".to_string());
    }
    let task_id = NEXT_TASK_ID.fetch_add(1, Ordering::Relaxed);
    let handle = TaskHandle {
        task_id,
        label: label.clone(),
    };

    std::thread::spawn(move || {
        let _guard = BusyGuard(busy);
        let _ = app.emit(
            "spark://task",
            TaskEvent {
                task_id,
                label: label.clone(),
                state: "running",
                exit_code: None,
                error: None,
            },
        );
        let mut child = match spark_command(&bin)
            .args(&args)
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
        {
            Ok(c) => c,
            Err(e) => {
                let _ = app.emit(
                    "spark://task",
                    TaskEvent {
                        task_id,
                        label,
                        state: "error",
                        exit_code: None,
                        error: Some(format!("Cannot run spark: {e}")),
                    },
                );
                return;
            }
        };

        let stdout = child.stdout.take();
        let stderr = child.stderr.take();
        let app_out = app.clone();
        let app_err = app.clone();

        let out_thread = stdout.map(|s| {
            std::thread::spawn(move || {
                for line in BufReader::new(s).lines().map_while(Result::ok) {
                    let _ = app_out.emit(
                        "spark://output",
                        OutputEvent {
                            task_id,
                            stream: "stdout",
                            line,
                        },
                    );
                }
            })
        });
        let err_thread = stderr.map(|s| {
            std::thread::spawn(move || {
                for line in BufReader::new(s).lines().map_while(Result::ok) {
                    let _ = app_err.emit(
                        "spark://output",
                        OutputEvent {
                            task_id,
                            stream: "stderr",
                            line,
                        },
                    );
                }
            })
        });

        let status = child.wait();
        if let Some(t) = out_thread {
            let _ = t.join();
        }
        if let Some(t) = err_thread {
            let _ = t.join();
        }

        match status {
            Ok(s) if s.success() => {
                let _ = app.emit(
                    "spark://task",
                    TaskEvent {
                        task_id,
                        label,
                        state: "success",
                        exit_code: s.code(),
                        error: None,
                    },
                );
            }
            Ok(s) => {
                let _ = app.emit(
                    "spark://task",
                    TaskEvent {
                        task_id,
                        label,
                        state: "error",
                        exit_code: s.code(),
                        error: Some(format!("Command exited with code {}", s.code().unwrap_or(-1))),
                    },
                );
            }
            Err(e) => {
                let _ = app.emit(
                    "spark://task",
                    TaskEvent {
                        task_id,
                        label,
                        state: "error",
                        exit_code: None,
                        error: Some(e.to_string()),
                    },
                );
            }
        }
    });

    Ok(handle)
}

/// Detached helper so SPARK can update or uninstall SPARK GUI after it closes.
pub fn spawn_self_action(
    app: AppHandle,
    action: &str,
    beta: bool,
    version: Option<String>,
) -> Result<(), String> {
    let bin = require_spark()?;
    let target = match (action, version.as_deref()) {
        ("update", Some(v)) if !v.trim().is_empty() => {
            format!("spark-gui@{}", v.trim())
        }
        _ => "spark-gui".to_string(),
    };
    let subcmd = if action == "uninstall" {
        "uninstall"
    } else if version.is_some() {
        "install"
    } else {
        "update"
    };
    let beta_flag = if action == "update" && beta && version.is_none() {
        " --beta"
    } else {
        ""
    };
    let exe = env::current_exe().ok();

    if cfg!(windows) {
        let mut cmd = Command::new("powershell");
        let relaunch = if action == "update" {
            if let Some(ref p) = exe {
                let _ = p;
                "; if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $env:SPARK_GUI_EXE)) { Start-Process -FilePath $env:SPARK_GUI_EXE }"
            } else {
                ""
            }
        } else {
            ""
        };
        let script = format!(
            "Start-Sleep -Seconds 2; & $env:SPARK_BIN {subcmd} {target}{beta_flag}{relaunch}"
        );
        cmd.args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &script])
            .env("SPARK_BIN", &bin)
            .env("PATH", augmented_path())
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null());
        if let Some(ref p) = exe {
            cmd.env("SPARK_GUI_EXE", p);
        }
        #[cfg(windows)]
        {
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            std::os::windows::process::CommandExt::creation_flags(&mut cmd, CREATE_NO_WINDOW);
        }
        cmd.spawn()
            .map_err(|e| format!("Failed to start update helper: {e}"))?;
    } else {
        let script = if action == "uninstall" {
            format!("sleep 2; \"$SPARK_BIN\" {subcmd} {target}")
        } else if cfg!(target_os = "macos") {
            format!(
                "sleep 2; \"$SPARK_BIN\" {subcmd} {target}{beta_flag} && open -a \"SPARK GUI\""
            )
        } else {
            format!(
                "sleep 2; \"$SPARK_BIN\" {subcmd} {target}{beta_flag} && (if [ -x /opt/'SPARK GUI'/kts-spark-gui ]; then nohup /opt/'SPARK GUI'/kts-spark-gui >/dev/null 2>&1 & elif [ -x \"$HOME/.local/share/spark/spark-gui/kts-spark-gui\" ]; then nohup \"$HOME/.local/share/spark/spark-gui/kts-spark-gui\" >/dev/null 2>&1 & fi)"
            )
        };
        let mut cmd = Command::new("sh");
        cmd.args(["-c", &script])
            .env("SPARK_BIN", &bin)
            .env("PATH", augmented_path())
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null());
        #[cfg(unix)]
        std::os::unix::process::CommandExt::process_group(&mut cmd, 0);
        cmd.spawn()
            .map_err(|e| format!("Failed to start update helper: {e}"))?;
    }

    app.exit(0);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_list_json_and_table() {
        let raw = r#"{
            "spark_version": "0.6.0",
            "beta": false,
            "products": [
                {
                    "id": "blueprint",
                    "name": "Blueprint",
                    "type": "app",
                    "source": "Blueprint-Releases",
                    "installed": "2026.2.0",
                    "latest": "2026.2.1",
                    "status": "update_available",
                    "error": null
                },
                {
                    "id": "arianna",
                    "name": "Arianna",
                    "type": "crate",
                    "source": "kts-arianna",
                    "installed": null,
                    "latest": null,
                    "status": "error",
                    "error": "offline"
                }
            ]
        }"#;
        let parsed = parse_list_json(raw, false).unwrap();
        assert!(parsed.used_json);
        assert_eq!(parsed.spark_version.as_deref(), Some("0.6.0"));
        assert_eq!(parsed.products.len(), 2);
        assert_eq!(parsed.products[0].status, "update_available");
        assert_eq!(parsed.warnings, vec!["Arianna: offline"]);

        let table = r#"
  ╭───────────────────┬──────────┬──────────┬────────────────────╮
  │ PRODUCT           │ INSTALLED│ LATEST   │ STATUS             │
  ├───────────────────┼──────────┼──────────┼────────────────────┤
  │ spiker-scoreboard │ 2026.2.1 │ 2026.2.2 │ ▲ update available │
  │ blueprint         │ -        │ 2026.2.1 │ ○ not installed    │
  │ spark             │ 0.5.1    │ 0.5.1    │ ● up to date       │
  ╰───────────────────┴──────────┴──────────┴────────────────────╯
"#;
        let parsed_tb = parse_list_table(table, "", false).unwrap();
        assert!(!parsed_tb.used_json);
        assert_eq!(parsed_tb.products.len(), 3);
        assert_eq!(parsed_tb.products[0].status, "update_available");
        assert_eq!(parsed_tb.products[1].installed, None);
        assert_eq!(parsed_tb.products[2].status, "up_to_date");
    }

    #[test]
    fn parses_versions_json_and_text() {
        let raw = r#"{
            "id": "blueprint",
            "name": "Blueprint",
            "installed": "2026.2.1",
            "versions": [
                { "version": "2026.3.0-beta.1", "prerelease": true },
                { "version": "2026.2.1", "prerelease": false }
            ]
        }"#;
        let parsed = parse_versions_json(raw).unwrap();
        assert_eq!(parsed.versions.len(), 2);
        assert!(parsed.versions[0].prerelease);
        assert!(!parsed.versions[1].prerelease);

        let text = "2026.3.0-rc.1\n2026.2.1\n";
        let fb = parse_versions_text("blueprint", text);
        assert!(!fb.used_json);
        assert_eq!(fb.versions.len(), 2);
        assert!(fb.versions[0].prerelease);
    }

    #[test]
    fn parses_settings_json_and_table() {
        let raw = r#"{
            "autorun": true,
            "interval_minutes": 30,
            "log_path": "/tmp/spark.log",
            "log_exists": false,
            "products": [
                { "id": "blueprint", "name": "Blueprint", "autoupdate": true, "beta": true, "takes_password": false }
            ]
        }"#;
        let parsed = parse_settings_json(raw).unwrap();
        assert!(parsed.autorun);
        assert_eq!(parsed.interval_minutes, 30);
        assert!(parsed.products[0].autoupdate);
        assert!(parsed.products[0].beta);

        let table = r#"
  ╭──────────────────────────┬──────────╮
  │ SETTING                  │ VALUE    │
  ├──────────────────────────┼──────────┤
  │ autorun (every 30 min)   │ on       │
  │ autoupdate blueprint     │ on, beta │
  │ autoupdate arianna       │ off      │
  ╰──────────────────────────┴──────────╯
  ▸ Background log: /tmp/autorun.log
"#;
        let fb = parse_settings_table(table).unwrap();
        assert!(fb.autorun);
        assert_eq!(fb.log_path, "/tmp/autorun.log");
        assert_eq!(fb.products.len(), 2);
        assert!(fb.products[0].autoupdate && fb.products[0].beta);
        assert!(!fb.products[1].autoupdate);
    }

    #[test]
    fn validates_ids_and_versions() {
        assert!(validate_product_id("spark-gui").is_ok());
        assert!(validate_product_id("blueprint").is_ok());
        assert!(validate_product_id("../evil").is_err());
        assert!(validate_product_id("UPPER").is_err());
        assert!(validate_version("2026.3.0-beta.1").is_ok());
        assert!(validate_version("1.0.0;rm -rf /").is_err());
        assert!(version_at_least("0.6.0", 0, 6));
        assert!(version_at_least("1.0.0", 0, 6));
        assert!(!version_at_least("0.5.1", 0, 6));
    }

    #[test]
    fn parses_release_dates() {
        let sample = r#"{"tag_name":"v0.6.0","published_at":"2027-01-01T11:42:30Z"}"#;
        assert_eq!(extract_published_date(sample).as_deref(), Some("2027-01-01"));
        assert_eq!(extract_published_date(r#"{"published_at":"bad"}"#), None);
        assert_eq!(format_utc_date(0), "1970-01-01");
        assert_eq!(format_utc_date(1_735_689_600), "2025-01-01");
        assert!(is_iso_date("2027-01-01"));
        assert!(!is_iso_date("2027/01/01"));
    }
}
