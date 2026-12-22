import React, { useState, useEffect, useCallback } from 'react';
import { resumeApi } from '../api/resume';
import { ResumeMetadata } from '../types/resume';
import { ResumeUploader } from '../components/resume/ResumeUploader';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useToast } from '../context/ToastContext';

export const ResumePage: React.FC = () => {
  const [resume, setResume] = useState<ResumeMetadata | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const { showSuccess, showError } = useToast();

  const fetchResume = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await resumeApi.getResume();
      setResume(data);
    } catch (err: any) {
      // 404 simply means no resume uploaded yet
      if (err.status === 404) {
        setResume(null);
      } else {
        showError('Resume Error', err.message || 'Could not fetch resume metadata.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchResume();
  }, [fetchResume]);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const res = await resumeApi.uploadResume(file);
      showSuccess('Resume Uploaded', res.message || 'Resume saved successfully.');
      setResume({ filename: res.filename });
    } catch (err: any) {
      showError('Upload Failed', err.message || 'Could not upload PDF resume.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async () => {
    if (!resume) return;
    setIsDownloading(true);
    try {
      await resumeApi.downloadResume(resume.filename);
      showSuccess('Download Started', 'Your PDF resume is downloading.');
    } catch (err: any) {
      showError('Download Failed', err.message || 'Could not download resume.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await resumeApi.deleteResume();
      showSuccess('Resume Deleted', 'Resume removed from server.');
      setResume(null);
    } catch (err: any) {
      showError('Delete Failed', err.message || 'Could not delete resume.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.12em', color: 'var(--text-subtle)', marginBottom: '0.25rem' }}>
          DOCUMENT LIBRARY
        </div>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.03em' }}>
          Resume Document
        </h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          Manage your master CV file for job submissions.
        </p>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Checking resume status..." />
      ) : (
        <ResumeUploader
          resume={resume}
          onUpload={handleUpload}
          onDownload={handleDownload}
          onDelete={handleDelete}
          isUploading={isUploading}
          isDownloading={isDownloading}
          isDeleting={isDeleting}
        />
      )}
    </div>
  );
};
