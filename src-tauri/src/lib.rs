use std::process::{Child, Command};
use std::sync::{Arc, Mutex};
use tauri::{Manager, RunEvent, path::BaseDirectory};

struct AppState {
    child_process: Arc<Mutex<Option<Child>>>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let child_process: Arc<Mutex<Option<Child>>> = Arc::new(Mutex::new(None));
    let child_process_clone = Arc::clone(&child_process);

    tauri::Builder::default()
        .manage(AppState {
            child_process: Arc::clone(&child_process),
        })
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(move |app| {
            // Resolve path to plantuml.jar in resources
            let resource_path = app
                .path()
                .resolve("resources/plantuml.jar", BaseDirectory::Resource)
                .expect("failed to resolve resource");

            println!("Starting PlantUML server from: {:?}", resource_path);

            // Spawn the background child process
            let child = Command::new("java")
                .arg("-Dapple.awt.UIElement=true")
                .arg("-Djava.awt.headless=true")
                .arg("-jar")
                .arg(resource_path)
                .arg("-picoweb")
                .arg("-p")
                .arg("8080")
                .spawn();

            match child {
                Ok(child) => {
                    let mut process_lock = child_process_clone.lock().unwrap();
                    *process_lock = Some(child);
                }
                Err(e) => {
                    eprintln!("Failed to start plantuml server: {}", e);
                    // We don't crash here, but maybe we should show a dialog
                }
            }

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(move |_app_handle, event| {
            if let RunEvent::Exit = event {
                // Gracefully kill the child process on app exit
                let mut process_lock = child_process.lock().unwrap();
                if let Some(mut child) = process_lock.take() {
                    println!("Shutting down PlantUML server...");
                    let _ = child.kill();
                }
            }
        });
}
