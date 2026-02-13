export interface Task {
  id: number;
  name: string;
  date: string;
  client_id: number;
  project_id: number;
}

export interface TaskWithRelations extends Task {
  client_name: string;
  client_price: string;
  project_name: string;
}

export interface TaskWithTimeSummary extends TaskWithRelations {
  time_count: number;
  total_seconds: number;
}
