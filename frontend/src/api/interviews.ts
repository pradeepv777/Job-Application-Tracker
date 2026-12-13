import { request } from './client';
import {
  InterviewCreate,
  InterviewRead,
  InterviewUpdate,
} from '../types/interview';

export const interviewsApi = {
  createInterview: async (data: InterviewCreate): Promise<InterviewRead> => {
    return request<InterviewRead>('/interviews', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getApplicationInterviews: async (applicationId: number): Promise<InterviewRead[]> => {
    return request<InterviewRead[]>(`/interviews/application/${applicationId}`);
  },

  updateInterview: async (id: number, data: InterviewUpdate): Promise<InterviewRead> => {
    return request<InterviewRead>(`/interviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteInterview: async (id: number): Promise<void> => {
    return request<void>(`/interviews/${id}`, {
      method: 'DELETE',
    });
  },
};
