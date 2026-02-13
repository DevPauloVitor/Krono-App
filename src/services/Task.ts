import { getDb } from "./Database";
import type { TaskWithRelations, TaskWithTimeSummary } from "@/types";

export type { TaskWithRelations, TaskWithTimeSummary };

export async function getTasks(): Promise<TaskWithRelations[]> {
  const db = await getDb();
  return await db.select<TaskWithRelations[]>(
    `SELECT t.*, 
            c.name as client_name, c.price as client_price,
            p.name as project_name
     FROM tasks t
     LEFT JOIN clients c ON c.id = t.client_id
     LEFT JOIN projects p ON p.id = t.project_id
     ORDER BY t.date DESC`
  );
}

export async function getTasksByDate(
  date: string
): Promise<TaskWithRelations[]> {
  const db = await getDb();
  return await db.select<TaskWithRelations[]>(
    `SELECT t.*, 
            c.name as client_name, c.price as client_price,
            p.name as project_name
     FROM tasks t
     LEFT JOIN clients c ON c.id = t.client_id
     LEFT JOIN projects p ON p.id = t.project_id
     WHERE t.date = $1
     ORDER BY t.id DESC`,
    [date]
  );
}

export async function getTaskById(
  id: number
): Promise<TaskWithRelations | undefined> {
  const db = await getDb();
  const rows = await db.select<TaskWithRelations[]>(
    `SELECT t.*, 
            c.name as client_name, c.price as client_price,
            p.name as project_name
     FROM tasks t
     LEFT JOIN clients c ON c.id = t.client_id
     LEFT JOIN projects p ON p.id = t.project_id
     WHERE t.id = $1`,
    [id]
  );
  return rows[0];
}

export async function createTask(
  name: string,
  date: string,
  client_id: number,
  project_id: number
): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    "INSERT INTO tasks (name, date, client_id, project_id) VALUES ($1, $2, $3, $4)",
    [name, date, client_id, project_id]
  );
  return result.lastInsertId ?? 0;
}

export async function updateTask(
  id: number,
  name: string,
  date: string,
  client_id: number,
  project_id: number
): Promise<void> {
  const db = await getDb();
  await db.execute(
    "UPDATE tasks SET name = $1, date = $2, client_id = $3, project_id = $4 WHERE id = $5",
    [name, date, client_id, project_id, id]
  );
}

export async function deleteTask(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM times WHERE task_id = $1", [id]);
  await db.execute("DELETE FROM tasks WHERE id = $1", [id]);
}

export async function getNextTaskName(): Promise<string> {
  const db = await getDb();
  const rows = await db.select<{ cnt: number }[]>(
    "SELECT COUNT(*) as cnt FROM tasks"
  );
  const count = (rows[0]?.cnt ?? 0) + 1;
  return `Task - ${count}`;
}

export async function getTasksWithTimeSummary(): Promise<
  TaskWithTimeSummary[]
> {
  const db = await getDb();
  return await db.select<TaskWithTimeSummary[]>(
    `SELECT t.*,
            c.name as client_name, c.price as client_price,
            p.name as project_name,
            COUNT(tm.id) as time_count,
            COALESCE(SUM(strftime('%s', tm.datetime_end) - strftime('%s', tm.datetime_start)), 0) as total_seconds
     FROM tasks t
     LEFT JOIN clients c ON c.id = t.client_id
     LEFT JOIN projects p ON p.id = t.project_id
     LEFT JOIN times tm ON tm.task_id = t.id
     GROUP BY t.id
     ORDER BY t.date DESC, t.id DESC`
  );
}
