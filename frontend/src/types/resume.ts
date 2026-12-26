export interface ResumeMetadata {
  filename: string;
}

export interface ResumeUploadResponse {
  message: string;
  filename: string;
  resume_path?: string;
}
