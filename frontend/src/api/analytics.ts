import { request } from './client';
import { AnalyticsData } from '../types/analytics';

export const analyticsApi = {
  getAnalytics: async (): Promise<AnalyticsData> => {
    return request<AnalyticsData>('/analytics');
  },
};
