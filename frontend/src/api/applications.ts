import { request } from './client';
import {
  ApplicationCreate,
  ApplicationUpdate,
  ApplicationRead,
  PaginatedApplicationResponse,
  ApplicationQueryParams,
} from '../types/application';

export const applicationsApi = {
  getApplications: async (params?: ApplicationQueryParams): Promise<PaginatedApplicationResponse> => {
    const searchParams = new URLSearchParams();
    if (params) {
      if (params.search) searchParams.append('search', params.search);
      if (params.status) searchParams.append('status', params.status);
      if (params.page !== undefined) searchParams.append('page', params.page.toString());
      if (params.limit !== undefined) searchParams.append('limit', params.limit.toString());
      if (params.sort_by) searchParams.append('sort_by', params.sort_by);
      if (params.order) searchParams.append('order', params.order);
    }
    const query = searchParams.toString();
    return request<PaginatedApplicationResponse>(`/applications${query ? `?${query}` : ''}`);
  },

  getApplication: async (id: number): Promise<ApplicationRead> => {
    return request<ApplicationRead>(`/applications/${id}`);
  },

  createApplication: async (data: ApplicationCreate): Promise<{ id: number; message: string; company: string; salary: number }> => {
    return request<{ id: number; message: string; company: string; salary: number }>('/applications', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateApplication: async (id: number, data: ApplicationUpdate): Promise<ApplicationRead> => {
    return request<ApplicationRead>(`/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteApplication: async (id: number): Promise<void> => {
    return request<void>(`/applications/${id}`, {
      method: 'DELETE',
    });
  },
};
