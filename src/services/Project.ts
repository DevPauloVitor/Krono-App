import { getDb } from "./Database";
import type { Project, ProjectWithTotalTime } from "@/types";

export type { Project, ProjectWithTotalTime };

export async function getProjects(): Promise<Project[]> {
  const db = await getDb();
  return await db.select<Project[]>("SELECT * FROM projects ORDER BY name");
}

export async function getProjectById(
  id: number
): Promise<Project | undefined> {
  const db = await getDb();
  const rows = await db.select<Project[]>(
    "SELECT * FROM projects WHERE id = $1",
    [id]
  );
  return rows[0];
}

export async function createProject(name: string): Promise<number> {
  const db = await getDb();
  const result = await db.execute("INSERT INTO projects (name) VALUES ($1)", [
    name,
  ]);
  return result.lastInsertId ?? 0;
}

export async function updateProject(
  id: number,
  name: string
): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE projects SET name = $1 WHERE id = $2", [name, id]);
}

export async function deleteProject(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM projects WHERE id = $1", [id]);
}

export async function getProjectsWithTotalTime(): Promise<
  ProjectWithTotalTime[]
> {
  const db = await getDb();
  return await db.select<ProjectWithTotalTime[]>(
    `SELECT p.*,
            COALESCE(SUM(strftime('%s', tm.datetime_end) - strftime('%s', tm.datetime_start)), 0) as total_seconds
     FROM projects p
     LEFT JOIN tasks t ON t.project_id = p.id
     LEFT JOIN times tm ON tm.task_id = t.id
     GROUP BY p.id
     ORDER BY p.name`
  );
}
