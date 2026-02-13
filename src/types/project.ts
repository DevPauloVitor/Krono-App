export interface Project {
  id: number;
  name: string;
}

export interface ProjectWithTotalTime extends Project {
  total_seconds: number;
}
