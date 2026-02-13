import { getDb } from "./Database";
import type {
  Time,
  TimeWithRelations,
  DailySeconds,
  WeeklyStats,
  ReportTask,
  ReportData,
} from "@/types";

export type { Time, TimeWithRelations, DailySeconds, WeeklyStats, ReportTask, ReportData };

export async function getTimes(): Promise<TimeWithRelations[]> {
  const db = await getDb();
  return await db.select<TimeWithRelations[]>(
    `SELECT tm.*,
            t.name as task_name,
            c.name as client_name,
            p.name as project_name
     FROM times tm
     LEFT JOIN tasks t ON t.id = tm.task_id
     LEFT JOIN clients c ON c.id = t.client_id
     LEFT JOIN projects p ON p.id = t.project_id
     ORDER BY tm.datetime_start DESC`
  );
}

export async function getTimesByTask(taskId: number): Promise<Time[]> {
  const db = await getDb();
  return await db.select<Time[]>(
    "SELECT * FROM times WHERE task_id = $1 ORDER BY datetime_start DESC",
    [taskId]
  );
}

export async function getTimeById(id: number): Promise<Time | undefined> {
  const db = await getDb();
  const rows = await db.select<Time[]>(
    "SELECT * FROM times WHERE id = $1",
    [id]
  );
  return rows[0];
}

export async function createTime(
  datetime_start: string,
  datetime_end: string,
  task_id: number
): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    "INSERT INTO times (datetime_start, datetime_end, task_id) VALUES ($1, $2, $3)",
    [datetime_start, datetime_end, task_id]
  );
  return result.lastInsertId ?? 0;
}

export async function updateTime(
  id: number,
  datetime_start: string,
  datetime_end: string,
  task_id: number
): Promise<void> {
  const db = await getDb();
  await db.execute(
    "UPDATE times SET datetime_start = $1, datetime_end = $2, task_id = $3 WHERE id = $4",
    [datetime_start, datetime_end, task_id, id]
  );
}

export async function deleteTime(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM times WHERE id = $1", [id]);
}

export async function getTotalMinutesByTask(taskId: number): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ total: number }[]>(
    `SELECT COALESCE(SUM(
      (strftime('%s', datetime_end) - strftime('%s', datetime_start)) / 60
    ), 0) as total
     FROM times WHERE task_id = $1`,
    [taskId]
  );
  return rows[0]?.total ?? 0;
}

export async function getTotalMinutesByDate(date: string): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ total: number }[]>(
    `SELECT COALESCE(SUM(
      (strftime('%s', tm.datetime_end) - strftime('%s', tm.datetime_start)) / 60
    ), 0) as total
     FROM times tm
     LEFT JOIN tasks t ON t.id = tm.task_id
     WHERE t.date = $1`,
    [date]
  );
  return rows[0]?.total ?? 0;
}

// --- Relatórios ---

export async function getReportData(
  startDate: string,
  endDate: string,
  projectId?: number,
  clientId?: number
): Promise<ReportData> {
  const db = await getDb();

  let where = "WHERE tm.datetime_start >= $1 AND tm.datetime_start < $2";
  const params: (string | number)[] = [startDate, endDate];
  let idx = 3;

  if (projectId != null) {
    where += ` AND t.project_id = $${idx}`;
    params.push(projectId);
    idx++;
  }
  if (clientId != null) {
    where += ` AND t.client_id = $${idx}`;
    params.push(clientId);
    idx++;
  }

  const statsRows = await db.select<
    {
      total_seconds: number;
      total_earnings: number;
      active_projects: number;
      tracked_tasks: number;
    }[]
  >(
    `SELECT
      COALESCE(SUM(strftime('%s', tm.datetime_end) - strftime('%s', tm.datetime_start)), 0) as total_seconds,
      COALESCE(SUM(
        (strftime('%s', tm.datetime_end) - strftime('%s', tm.datetime_start)) / 3600.0 * CAST(c.price AS REAL)
      ), 0) as total_earnings,
      COUNT(DISTINCT p.id) as active_projects,
      COUNT(DISTINCT t.id) as tracked_tasks
     FROM times tm
     LEFT JOIN tasks t ON t.id = tm.task_id
     LEFT JOIN clients c ON c.id = t.client_id
     LEFT JOIN projects p ON p.id = t.project_id
     ${where}`,
    params
  );

  const stats = statsRows[0] ?? {
    total_seconds: 0,
    total_earnings: 0,
    active_projects: 0,
    tracked_tasks: 0,
  };

  const tasks = await db.select<ReportTask[]>(
    `SELECT t.id, t.name, t.date,
            p.name as project_name,
            c.name as client_name,
            c.price as client_price,
            COUNT(tm.id) as time_count,
            COALESCE(SUM(strftime('%s', tm.datetime_end) - strftime('%s', tm.datetime_start)), 0) as total_seconds
     FROM times tm
     LEFT JOIN tasks t ON t.id = tm.task_id
     LEFT JOIN clients c ON c.id = t.client_id
     LEFT JOIN projects p ON p.id = t.project_id
     ${where}
     GROUP BY t.id
     ORDER BY t.date DESC, t.id DESC`,
    params
  );

  return {
    totalSeconds: stats.total_seconds,
    totalEarnings: stats.total_earnings,
    activeProjects: stats.active_projects,
    trackedTasks: stats.tracked_tasks,
    tasks,
  };
}

export async function getDailySeconds(
  startDate: string,
  endDate: string,
  projectId?: number,
  clientId?: number
): Promise<DailySeconds[]> {
  const db = await getDb();

  let where = "WHERE tm.datetime_start >= $1 AND tm.datetime_start < $2";
  const params: (string | number)[] = [startDate, endDate];
  let idx = 3;

  if (projectId != null) {
    where += ` AND t.project_id = $${idx}`;
    params.push(projectId);
    idx++;
  }
  if (clientId != null) {
    where += ` AND t.client_id = $${idx}`;
    params.push(clientId);
    idx++;
  }

  return await db.select<DailySeconds[]>(
    `SELECT DATE(tm.datetime_start) as date,
            COALESCE(SUM(strftime('%s', tm.datetime_end) - strftime('%s', tm.datetime_start)), 0) as seconds
     FROM times tm
     LEFT JOIN tasks t ON t.id = tm.task_id
     ${where}
     GROUP BY DATE(tm.datetime_start)
     ORDER BY date ASC`,
    params
  );
}

export async function getWeeklyStats(): Promise<WeeklyStats> {
  const db = await getDb();
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const monday = new Date(now);
  monday.setDate(now.getDate() - diff);
  monday.setHours(0, 0, 0, 0);
  const mondayStr = monday.toISOString();

  const rows = await db.select<
    { total_seconds: number; task_count: number }[]
  >(
    `SELECT 
      COALESCE(SUM(strftime('%s', tm.datetime_end) - strftime('%s', tm.datetime_start)), 0) as total_seconds,
      COUNT(DISTINCT t.id) as task_count
     FROM times tm
     LEFT JOIN tasks t ON t.id = tm.task_id
     WHERE tm.datetime_start >= $1`,
    [mondayStr]
  );
  return {
    totalSeconds: rows[0]?.total_seconds ?? 0,
    taskCount: rows[0]?.task_count ?? 0,
  };
}
