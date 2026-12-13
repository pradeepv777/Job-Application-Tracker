export interface SalaryStats {
  average: number;
  highest: number;
  lowest: number;
}

export interface ApplicationStats {
  total: number;
  applied: number;
  interview: number;
  offer: number;
  rejected: number;
}

export interface InterviewStats {
  total: number;
  scheduled: number;
  completed: number;
  upcoming: number;
}

export interface AnalyticsData {
  salary: SalaryStats;
  applications: ApplicationStats;
  interviews: InterviewStats;
  success_rate: number;
}
