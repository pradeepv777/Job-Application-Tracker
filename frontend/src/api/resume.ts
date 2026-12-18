import { request, downloadFile, getToken } from './client';
import { ResumeMetadata, ResumeUploadResponse } from '../types/resume';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export const getResumeDisplayName = (resumePath?: string | null): string => {
  if (!resumePath) return '';
  const parts = resumePath.split(/[/\\]/);
  return parts[parts.length - 1] || resumePath;
};

export interface AtsMatchResult {
  match_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  total_keywords: number;
}

export const resumeApi = {
  getResume: async (): Promise<ResumeMetadata> => {
    return request<ResumeMetadata>('/resume');
  },

  uploadResume: async (file: File): Promise<ResumeUploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    return request<ResumeUploadResponse>('/resume/upload', {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  },

  downloadResume: async (filename?: string): Promise<void> => {
    return downloadFile('/resume/download', filename || 'resume.pdf');
  },

  deleteResume: async (): Promise<void> => {
    return request<void>('/resume', {
      method: 'DELETE',
    });
  },

  uploadApplicationResume: async (applicationId: number, file: File): Promise<ResumeUploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    return request<ResumeUploadResponse>(`/resume/application/${applicationId}/upload`, {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  },

  downloadApplicationResume: async (applicationId: number, filename?: string): Promise<void> => {
    return downloadFile(
      `/resume/application/${applicationId}/download`,
      filename || `application_${applicationId}_resume.pdf`
    );
  },

  fetchApplicationResumeBlobUrl: async (applicationId: number): Promise<string> => {
    const token = getToken();
    const res = await fetch(`${API_BASE_URL}/resume/application/${applicationId}/download?inline=true`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error('Could not load resume preview.');
    }
    const blob = await res.blob();
    const pdfBlob = new Blob([blob], { type: 'application/pdf' });
    return URL.createObjectURL(pdfBlob);
  },

  deleteApplicationResume: async (applicationId: number): Promise<void> => {
    return request<void>(`/resume/application/${applicationId}`, {
      method: 'DELETE',
    });
  },

  fetchMasterResumeBlobUrl: async (): Promise<string> => {
    const token = getToken();
    const res = await fetch(`${API_BASE_URL}/resume/download?inline=true`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error('Could not load master resume preview.');
    }
    const blob = await res.blob();
    return URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
  },

  getAtsMatch: async (applicationId: number): Promise<AtsMatchResult> => {
    return request<AtsMatchResult>(`/resume/application/${applicationId}/ats-match`);
  },
};
