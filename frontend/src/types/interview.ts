export type InterviewResult = 'Scheduled' | 'Completed' | 'Cancelled';

export interface InterviewCreate {
  application_id: number;
  round: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  interviewer: string;
  notes: string;
  result: InterviewResult;
}

export interface InterviewUpdate {
  round: string;
  date: string;
  time: string;
  interviewer: string;
  notes: string;
  result: InterviewResult;
}

export interface InterviewRead {
  id: number;
  application_id: number;
  round: string;
  date: string;
  time: string;
  interviewer: string;
  notes: string;
  result: InterviewResult;
}

export interface InterviewWithAppRead extends InterviewRead {
  company: string;
  role: string;
}
