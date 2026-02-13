use tauri_plugin_sql::{Migration, MigrationKind};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create_clients_table",
            sql: "CREATE TABLE IF NOT EXISTS clients (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR NOT NULL,
                price VARCHAR NOT NULL
            );",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "create_projects_table",
            sql: "CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR NOT NULL
            );",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "create_tasks_table",
            sql: "CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                date DATE NOT NULL,
                client_id INTEGER NOT NULL,
                project_id INTEGER NOT NULL,
                FOREIGN KEY (client_id) REFERENCES clients(id),
                FOREIGN KEY (project_id) REFERENCES projects(id)
            );",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "create_times_table",
            sql: "CREATE TABLE IF NOT EXISTS times (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                datetime_start TIMESTAMP NOT NULL,
                datetime_end TIMESTAMP NOT NULL,
                task_id INTEGER NOT NULL,
                FOREIGN KEY (task_id) REFERENCES tasks(id)
            );",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 5,
            description: "add_default_client",
            sql: "INSERT INTO clients (name, price) VALUES ('Cliente padrão', '0.00');",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 6,
            description: "add_default_project",
            sql: "INSERT INTO projects (name) VALUES ('Projeto padrão');",
            kind: MigrationKind::Up,
        }
    ];

    tauri::Builder::default()
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:krono.db", migrations)
                .build(),
        )
        .plugin(tauri_plugin_opener::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
