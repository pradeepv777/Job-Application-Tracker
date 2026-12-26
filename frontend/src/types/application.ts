export type ApplicationStatus = 'Applied' | 'Interview' | 'Offer' | 'Rejected';

export interface ApplicationCreate {
  company: string;
  role: string;
  salary: number;
  status: ApplicationStatus;
  job_description?: string | null;
}

export interface ApplicationUpdate {
  company: string;
  role: string;
  salary: number;
  status: ApplicationStatus;
  job_description?: string | null;
}

export interface ApplicationRead {
  id: number;
  company: string;
  role: string;
  salary: number;
  status: ApplicationStatus;
  resume_path?: string | null;
  job_description?: string | null;
}

export interface PaginatedApplicationResponse {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  items: ApplicationRead[];
}

export interface ApplicationQueryParams {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
  sort_by?: 'id' | 'company' | 'role' | 'salary' | 'status';
  order?: 'asc' | 'desc';
}
