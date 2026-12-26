import { request, downloadFile, fetchBlobUrl } from './client';
import { ResumeMetadata, ResumeUploadResponse } from '../types/resume';

export const getResumeDisplayName = (resumePath?: string | null): string => {
  if (!resumePath) return '';
  const parts = resumePath.split(/[/\\]/);
  const last = parts[parts.length - 1] || resumePath;
  return last.replace(/^[0-9a-f]{8}_/, '');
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
    return fetchBlobUrl(
      `/resume/application/${applicationId}/download?inline=true`,
      'Could not load resume preview.'
    );
  },

  deleteApplicationResume: async (applicationId: number): Promise<void> => {
    return request<void>(`/resume/application/${applicationId}`, {
      method: 'DELETE',
    });
  },

  fetchMasterResumeBlobUrl: async (): Promise<string> => {
    return fetchBlobUrl(
      '/resume/download?inline=true',
      'Could not load master resume preview.'
    );
  },

  getAtsMatch: async (applicationId: number): Promise<AtsMatchResult> => {
    return request<AtsMatchResult>(`/resume/application/${applicationId}/ats-match`);
  },
};
