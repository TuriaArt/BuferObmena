#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::hash::{Hash, Hasher};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::Duration;

use base64::Engine as _;
use tauri::{AppHandle, Manager, Runtime, WebviewWindow};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

struct PanelState {
    side: Mutex<String>,
    watching: AtomicBool,
}

#[tauri::command]
fn steklo_set_always_on_top<R: Runtime>(
    window: WebviewWindow<R>,
    enabled: bool,
) -> Result<(), String> {
    window.set_always_on_top(enabled).map_err(|e| e.to_string())
}

#[tauri::command]
fn steklo_dock<R: Runtime>(
    window: WebviewWindow<R>,
    state: tauri::State<'_, PanelState>,
    side: String,
) {
    let side = if side == "left" { "left" } else { "right" };
    if let Ok(mut current) = state.side.lock() {
        *current = side.to_string();
    }
    dock(&window, side);
}

#[tauri::command]
fn steklo_set_watch(state: tauri::State<'_, PanelState>, enabled: bool) {
    state.watching.store(enabled, Ordering::Relaxed);
}

#[tauri::command]
fn steklo_set_hotkey<R: Runtime>(app: AppHandle<R>, shortcut: String) -> String {
    let _ = app.global_shortcut().unregister_all();
    let active = if app.global_shortcut().register(shortcut.as_str()).is_ok() {
        shortcut
    } else {
        "не зарегистрирована".to_string()
    };
    publish_active_shortcut(&app, &active);
    active
}

#[tauri::command]
fn steklo_load_history<R: Runtime>(app: AppHandle<R>) -> String {
    let Ok(dir) = app.path().app_data_dir() else {
        return String::new();
    };
    std::fs::read_to_string(dir.join("history.json")).unwrap_or_default()
}

#[tauri::command]
fn steklo_save_history<R: Runtime>(app: AppHandle<R>, content: String) {
    let Ok(dir) = app.path().app_data_dir() else {
        return;
    };
    let _ = std::fs::create_dir_all(&dir);
    let _ = std::fs::write(dir.join("history.json"), content);
}

#[tauri::command]
fn steklo_edit_image(data_url: String, editor: String) -> Result<(), String> {
    let (_, b64) = data_url
        .split_once(',')
        .ok_or_else(|| "invalid data url".to_string())?;
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(b64)
        .map_err(|e| e.to_string())?;
    let dir = std::env::temp_dir().join("steklo");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let path = dir.join(format!("clip-{stamp}.png"));
    std::fs::write(&path, bytes).map_err(|e| e.to_string())?;
    let editor = if editor.trim().is_empty() {
        "mspaint".to_string()
    } else {
        editor
    };
    std::process::Command::new(&editor)
        .arg(&path)
        .spawn()
        .map_err(|e| format!("{editor}: {e}"))?;
    Ok(())
}

fn toggle_or_focus_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let visible = window.is_visible().unwrap_or(true);
        let minimized = window.is_minimized().unwrap_or(false);
        let focused = window.is_focused().unwrap_or(false);

        if !visible || minimized || !focused {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
            let _ = window.eval("window.dispatchEvent(new CustomEvent('steklo:open-sidebar'));");
        } else {
            let _ = window.hide();
        }
    }
}

fn publish_active_shortcut<R: Runtime>(app: &AppHandle<R>, active: &str) {
    if let Some(window) = app.get_webview_window("main") {
        let title = format!("Буфер обмена · {}", active);
        let _ = window.set_title(&title);
        // Rust's debug string is a valid JS string literal for these fixed values.
        let _ = window.eval(format!(
            "window.dispatchEvent(new CustomEvent('steklo:shortcut', {{ detail: {{ active: {:?} }} }}));",
            active
        ));
    }
}

// Pins the panel to one edge of the work area, 12 px from the screen edges.
// The monitor under the mouse cursor wins so the panel follows the user across displays.
fn dock<R: Runtime>(window: &WebviewWindow<R>, side: &str) {
    let cursor_monitor = window
        .cursor_position()
        .ok()
        .and_then(|point| window.monitor_from_point(point.x, point.y).ok().flatten());
    let Some(monitor) = cursor_monitor.or_else(|| window.current_monitor().ok().flatten()) else {
        return;
    };
    let target_scale = monitor.scale_factor();
    let win_scale = window.scale_factor().unwrap_or(target_scale);
    let area = monitor.work_area();
    let Ok(size) = window.outer_size() else {
        return;
    };
    let margin = (12.0 * target_scale).round() as i32;
    // Keep the logical (CSS px) width when the panel travels between monitors
    // with different DPI scaling, otherwise the webview is wider than the window.
    let ratio = if win_scale > 0.0 {
        target_scale / win_scale
    } else {
        1.0
    };
    let width = ((size.width as f64 * ratio).round() as u32)
        .clamp((340.0 * target_scale) as u32, (900.0 * target_scale) as u32);
    let max_height = (area.size.height as i32 - margin * 2).max(200) as u32;
    let height = ((size.height as f64 * ratio).round() as u32).min(max_height);
    if width != size.width || height != size.height {
        let _ = window.set_size(tauri::PhysicalSize::new(width, height));
    }
    let x = if side == "left" {
        area.position.x as i32 + margin
    } else {
        area.position.x as i32 + area.size.width as i32 - width as i32 - margin
    };
    let y = area.position.y as i32 + margin;
    let _ = window.set_position(tauri::Position::Physical(tauri::PhysicalPosition { x, y }));
}

// The interface listens for DOM CustomEvents, so native events are dispatched
// through window.eval with a JSON payload (a valid JS object literal).
fn dispatch_clip<R: Runtime>(app: &AppHandle<R>, payload: serde_json::Value) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.eval(format!(
            "window.dispatchEvent(new CustomEvent('steklo:native-clip', {{ detail: {} }}));",
            payload
        ));
    }
}

fn encode_png(width: u32, height: u32, rgba: &[u8]) -> Option<Vec<u8>> {
    let image = image::RgbaImage::from_raw(width, height, rgba.to_vec())?;
    let mut out = std::io::Cursor::new(Vec::new());
    image::DynamicImage::ImageRgba8(image)
        .write_to(&mut out, image::ImageFormat::Png)
        .ok()?;
    Some(out.into_inner())
}

// Watches the real Windows clipboard (Ctrl+C, PrintScreen, ShareX, Snipping Tool...)
// and forwards every new entry to the interface as a `steklo:native-clip` event.
fn spawn_clipboard_watcher(app: AppHandle) {
    std::thread::spawn(move || {
        let Ok(mut clipboard) = arboard::Clipboard::new() else {
            eprintln!("[steklo] clipboard watcher unavailable");
            return;
        };
        let mut last_text = String::new();
        let mut last_image: u64 = 0;
        loop {
            std::thread::sleep(Duration::from_millis(700));
            if !app.state::<PanelState>().watching.load(Ordering::Relaxed) {
                continue;
            }
            if let Ok(text) = clipboard.get_text() {
                if !text.is_empty() && text != last_text {
                    last_text = text.clone();
                    last_image = 0;
                    dispatch_clip(&app, serde_json::json!({ "kind": "text", "text": text }));
                }
            }
            if let Ok(image) = clipboard.get_image() {
                let mut hasher = std::collections::hash_map::DefaultHasher::new();
                image.bytes.hash(&mut hasher);
                let hash = hasher.finish();
                if hash != last_image {
                    last_image = hash;
                    last_text.clear();
                    if let Some(png) =
                        encode_png(image.width as u32, image.height as u32, &image.bytes)
                    {
                        let data_url = format!(
                            "data:image/png;base64,{}",
                            base64::engine::general_purpose::STANDARD.encode(&png)
                        );
                        dispatch_clip(
                            &app,
                            serde_json::json!({
                                "kind": "image",
                                "dataUrl": data_url,
                                "width": image.width,
                                "height": image.height,
                                "bytes": png.len(),
                            }),
                        );
                    }
                }
            }
        }
    });
}

fn main() {
    tauri::Builder::default()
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
        .invoke_handler(tauri::generate_handler![
            steklo_set_always_on_top,
            steklo_dock,
            steklo_set_watch,
            steklo_set_hotkey,
            steklo_load_history,
            steklo_save_history,
            steklo_edit_image
        ])
        .setup(|app| {
            app.manage(PanelState {
                side: Mutex::new("right".to_string()),
                watching: AtomicBool::new(true),
            });

            if let Some(window) = app.get_webview_window("main") {
                dock(&window, "right");
            }

            // Win+V is reserved by Windows and is deliberately never attempted.
            let active = if app.global_shortcut().register("Ctrl+Shift+V").is_ok() {
                "Ctrl+Shift+V"
            } else if app.global_shortcut().register("Ctrl+Alt+V").is_ok() {
                "Ctrl+Alt+V"
            } else {
                "не зарегистрирована"
            };
            publish_active_shortcut(app.handle(), active);

            spawn_clipboard_watcher(app.handle().clone());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Steklo Clipboard");
}
