export interface Time {
  id: number;
  datetime_start: string;
  datetime_end: string;
  task_id: number;
}

export interface TimeWithRelations extends Time {
  task_name: string;
  client_name: string;
  project_name: string;
}

export interface DailySeconds {
  date: string;
  seconds: number;
}

export interface WeeklyStats {
  totalSeconds: number;
  taskCount: number;
}

export interface ReportTask {
  id: number;
  name: string;
  date: string;
  project_name: string;
  client_name: string;
  client_price: string;
  time_count: number;
  total_seconds: number;
}

export interface ReportData {
  totalSeconds: number;
  totalEarnings: number;
  activeProjects: number;
  trackedTasks: number;
  tasks: ReportTask[];
}
