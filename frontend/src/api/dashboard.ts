import { request } from './client';
import { DashboardData } from '../types/dashboard';

export const dashboardApi = {
  getDashboard: async (): Promise<DashboardData> => {
    return request<DashboardData>('/dashboard');
  },
};
