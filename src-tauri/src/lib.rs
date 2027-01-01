// SPDX-License-Identifier: GPL-2.0-only
// Copyright (c) 2026-2027 KekkoTech Software

mod spark;

use spark::{
    AutoupdateChange, ProductList, SettingsSnapshot, SparkInfo, TaskHandle, VersionsResponse,
};
use std::sync::Arc;
use std::sync::atomic::AtomicBool;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{AppHandle, Emitter, Manager, State};

const MENU_ABOUT_ID: &str = "about";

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
async fn set_autorun(
    app: AppHandle,
    state: State<'_, AppState>,
    on: bool,
) -> Result<TaskHandle, String> {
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
async fn apply_settings_batch(
    state: State<'_, AppState>,
    autorun: Option<bool>,
    updates: Vec<AutoupdateChange>,
) -> Result<(), String> {
    let busy = state.busy.clone();
    tauri::async_runtime::spawn_blocking(move || spark::apply_settings_batch(busy, autorun, updates))
        .await
        .map_err(|e| e.to_string())?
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

fn build_menu(app: &AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let pkg_name = app.package_info().name.clone();
    let about_item = MenuItem::with_id(app, MENU_ABOUT_ID, format!("About {pkg_name}"), true, None::<&str>)?;

    let window_menu = Submenu::with_items(
        app,
        "Window",
        true,
        &[
            &PredefinedMenuItem::minimize(app, None)?,
            &PredefinedMenuItem::maximize(app, None)?,
            #[cfg(target_os = "macos")]
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::close_window(app, None)?,
        ],
    )?;

    let edit_menu = Submenu::with_items(
        app,
        "Edit",
        true,
        &[
            &PredefinedMenuItem::undo(app, None)?,
            &PredefinedMenuItem::redo(app, None)?,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::cut(app, None)?,
            &PredefinedMenuItem::copy(app, None)?,
            &PredefinedMenuItem::paste(app, None)?,
            &PredefinedMenuItem::select_all(app, None)?,
        ],
    )?;

    let help_menu = Submenu::with_items(
        app,
        "Help",
        true,
        &[
            #[cfg(not(target_os = "macos"))]
            &about_item,
        ],
    )?;

    Menu::with_items(
        app,
        &[
            #[cfg(target_os = "macos")]
            &Submenu::with_items(
                app,
                pkg_name,
                true,
                &[
                    &about_item,
                    &PredefinedMenuItem::separator(app)?,
                    &PredefinedMenuItem::services(app, None)?,
                    &PredefinedMenuItem::separator(app)?,
                    &PredefinedMenuItem::hide(app, None)?,
                    &PredefinedMenuItem::hide_others(app, None)?,
                    &PredefinedMenuItem::separator(app)?,
                    &PredefinedMenuItem::quit(app, None)?,
                ],
            )?,
            #[cfg(not(target_os = "linux"))]
            &Submenu::with_items(
                app,
                "File",
                true,
                &[
                    &PredefinedMenuItem::close_window(app, None)?,
                    #[cfg(not(target_os = "macos"))]
                    &PredefinedMenuItem::quit(app, None)?,
                ],
            )?,
            &edit_menu,
            #[cfg(target_os = "macos")]
            &Submenu::with_items(
                app,
                "View",
                true,
                &[&PredefinedMenuItem::fullscreen(app, None)?],
            )?,
            &window_menu,
            &help_menu,
        ],
    )
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .menu(build_menu)
        .on_menu_event(|app, event| {
            if event.id().as_ref() == MENU_ABOUT_ID {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.unminimize();
                    let _ = window.set_focus();
                }
                let _ = app.emit("spark://open-about", ());
            }
        })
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
            apply_settings_batch,
            install_product,
            update_products,
            uninstall_product,
            self_update_gui,
            self_uninstall_gui,
        ])
        .run(tauri::generate_context!())
        .expect("error while running SPARK GUI");
}
