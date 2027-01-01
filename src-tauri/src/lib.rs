// SPDX-License-Identifier: GPL-2.0-only
// Copyright (c) 2026 KekkoTech Software

mod spark;

use spark::{ProductList, SettingsSnapshot, SparkInfo, TaskHandle, VersionsResponse};
use std::sync::Arc;
use std::sync::atomic::AtomicBool;
use tauri::{AppHandle, State};

struct AppState {
    busy: Arc<AtomicBool>,
}

#[tauri::command]
async fn get_spark_info() -> SparkInfo {
    tauri::async_runtime::spawn_blocking(spark::spark_info)
        .await
        .unwrap_or_else(|_| spark::empty_info())
}

#[tauri::command]
async fn list_products(beta: bool, refresh: bool) -> Result<ProductList, String> {
    tauri::async_runtime::spawn_blocking(move || spark::list_products(beta, refresh))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn list_versions(id: String, refresh: bool) -> Result<VersionsResponse, String> {
    tauri::async_runtime::spawn_blocking(move || spark::list_versions(&id, refresh))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn get_settings() -> Result<SettingsSnapshot, String> {
    tauri::async_runtime::spawn_blocking(spark::get_settings)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn read_autorun_log() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(spark::read_autorun_log)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn set_autorun(app: AppHandle, state: State<'_, AppState>, on: bool) -> Result<TaskHandle, String> {
    let flag = if on { "--autorun-true" } else { "--autorun-false" };
    let label = format!("spark settings {flag}");
    spark::spawn_task(app, state.busy.clone(), vec!["settings".into(), flag.into()], label)
}

#[tauri::command]
async fn set_autoupdate(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    enabled: bool,
    beta: bool,
) -> Result<TaskHandle, String> {
    spark::validate_product_id(&id)?;
    let mut args = vec!["settings".to_string(), id];
    if enabled {
        args.push("--autoupdate".to_string());
        if beta {
            args.push("--beta".to_string());
        }
    } else {
        args.push("--autoupdate-false".to_string());
    }
    let label = format!("spark {}", args.join(" "));
    spark::spawn_task(app, state.busy.clone(), args, label)
}

#[tauri::command]
async fn install_product(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    version: Option<String>,
    beta: bool,
) -> Result<TaskHandle, String> {
    spark::validate_product_id(&id)?;
    let target = match version.as_deref() {
        Some(v) if !v.trim().is_empty() => {
            spark::validate_version(v)?;
            format!("{id}@{}", v.trim())
        }
        _ => id,
    };
    let mut args = vec!["install".to_string(), target];
    if beta && version.is_none() {
        args.push("--beta".to_string());
    }
    let label = format!("spark {}", args.join(" "));
    spark::spawn_task(app, state.busy.clone(), args, label)
}

#[tauri::command]
async fn update_products(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<String>,
    all: bool,
    beta: bool,
) -> Result<TaskHandle, String> {
    let mut args = vec!["update".to_string()];
    if all {
        args.push("--all".to_string());
    } else {
        if ids.is_empty() {
            return Err("No products selected".into());
        }
        for id in &ids {
            spark::validate_product_id(id)?;
            args.push(id.clone());
        }
    }
    if beta {
        args.push("--beta".to_string());
    }
    let label = format!("spark {}", args.join(" "));
    spark::spawn_task(app, state.busy.clone(), args, label)
}

#[tauri::command]
async fn uninstall_product(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<TaskHandle, String> {
    spark::validate_product_id(&id)?;
    let args = if id == "spark" {
        vec!["uninstall".to_string()]
    } else {
        vec!["uninstall".to_string(), id]
    };
    let label = format!("spark {}", args.join(" "));
    spark::spawn_task(app, state.busy.clone(), args, label)
}

#[tauri::command]
async fn self_update_gui(
    app: AppHandle,
    beta: bool,
    version: Option<String>,
) -> Result<(), String> {
    if let Some(ref v) = version {
        spark::validate_version(v)?;
    }
    spark::spawn_self_action(app, "update", beta, version)
}

#[tauri::command]
async fn self_uninstall_gui(app: AppHandle) -> Result<(), String> {
    spark::spawn_self_action(app, "uninstall", false, None)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState {
            busy: Arc::new(AtomicBool::new(false)),
        })
        .invoke_handler(tauri::generate_handler![
            get_spark_info,
            list_products,
            list_versions,
            get_settings,
            read_autorun_log,
            set_autorun,
            set_autoupdate,
            install_product,
            update_products,
            uninstall_product,
            self_update_gui,
            self_uninstall_gui,
        ])
        .run(tauri::generate_context!())
        .expect("error while running SPARK GUI");
}
