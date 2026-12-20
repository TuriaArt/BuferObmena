#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{AppHandle, Manager, Runtime, WebviewWindow};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

#[tauri::command]
fn steklo_set_always_on_top<R: Runtime>(
    window: WebviewWindow<R>,
    enabled: bool,
) -> Result<(), String> {
    window.set_always_on_top(enabled).map_err(|e| e.to_string())
}

fn toggle_or_focus_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let visible = window.is_visible().unwrap_or(true);
        let minimized = window.is_minimized().unwrap_or(false);
        let focused = window.is_focused().unwrap_or(false);

        if !visible || minimized || !focused {
            let _ = window.unminimize();
            let _ = window.show();
            dock_right(&window);
            let _ = window.set_focus();
            let _ = window.eval("window.dispatchEvent(new CustomEvent('steklo:open-sidebar'));");
        } else {
            let _ = window.hide();
        }
    }
}

fn publish_active_shortcut<R: Runtime>(app: &AppHandle<R>, active: &str) {
    if let Some(window) = app.get_webview_window("main") {
        let title = format!("Стекло — Буфер обмена · {}", active);
        let _ = window.set_title(&title);
        // Rust's debug string is a valid JS string literal for these fixed values.
        let _ = window.eval(format!(
            "window.dispatchEvent(new CustomEvent('steklo:shortcut', {{ detail: {{ active: {:?} }} }}));",
            active
        ));
    }
}

#[cfg(target_os = "windows")]
fn apply_windows_vibrancy(window: &tauri::WebviewWindow) {
    use window_vibrancy::{apply_acrylic, apply_blur, apply_mica};

    // Acrylic fits a floating clipboard panel; fall back to Mica/Blur on older systems.
    let result = apply_acrylic(window, Some((16, 28, 48, 138)))
        .or_else(|_| apply_mica(window, Some(true)))
        .or_else(|_| apply_blur(window, Some((18, 18, 18, 125))));

    if let Err(error) = result {
        eprintln!("[steklo] window vibrancy unavailable, continuing with transparent CSS: {error}");
    }
}

#[cfg(not(target_os = "windows"))]
fn apply_windows_vibrancy(_window: &tauri::WebviewWindow) {}

// Keeps the panel pinned to the right edge of the work area, 12 px from the screen edges.
// The monitor under the mouse cursor wins so the panel follows the user across displays.
fn dock_right<R: Runtime>(window: &tauri::WebviewWindow<R>) {
    let cursor_monitor = window
        .cursor_position()
        .ok()
        .and_then(|point| window.monitor_from_point(point.x, point.y).ok().flatten());
    let Some(monitor) = cursor_monitor.or_else(|| window.current_monitor().ok().flatten()) else {
        return;
    };
    let scale = window.scale_factor().unwrap_or(1.0);
    let area = monitor.work_area();
    let Ok(size) = window.outer_size() else {
        return;
    };
    let margin = (12.0 * scale).round() as i32;
    let x = area.position.x as i32 + area.size.width as i32 - size.width as i32 - margin;
    let y = area.position.y as i32 + margin;
    let _ = window.set_position(tauri::Position::Physical(tauri::PhysicalPosition { x, y }));
}

fn main() {
    tauri::Builder::default()
        // Clipboard access is performed only by explicit frontend requests.
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state == ShortcutState::Pressed {
                        toggle_or_focus_window(app);
                    }
                })
                .build(),
        )
        .invoke_handler(tauri::generate_handler![steklo_set_always_on_top])
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                apply_windows_vibrancy(&window);
                dock_right(&window);
            }

            // Win+V is reserved by Windows and is deliberately never attempted.
            // Alt+V is preferred; Ctrl+Alt+V is a safe fallback if it is occupied.
            let active = if app.global_shortcut().register("Alt+V").is_ok() {
                "Alt+V"
            } else if app.global_shortcut().register("Ctrl+Alt+V").is_ok() {
                "Ctrl+Alt+V"
            } else {
                "не зарегистрирована"
            };
            publish_active_shortcut(app.handle(), active);
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Steklo Clipboard");
}
