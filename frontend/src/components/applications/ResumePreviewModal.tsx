import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { resumeApi } from '../../api/resume';
import { useToast } from '../../context/ToastContext';
import { Download } from 'lucide-react';

interface ResumePreviewModalProps {
  applicationId: number | null;
  filename: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ResumePreviewModal: React.FC<ResumePreviewModalProps> = ({
  applicationId,
  filename,
  isOpen,
  onClose,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showError } = useToast();

  const handleDownload = async () => {
    if (applicationId === null) return;
    try {
      await resumeApi.downloadApplicationResume(applicationId, filename);
    } catch (err: any) {
      showError('Download failed', err.message || 'Could not download PDF.');
    }
  };

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    if (isOpen && applicationId !== null) {
      setIsLoading(true);
      setError(null);
      resumeApi
        .fetchApplicationResumeBlobUrl(applicationId)
        .then((url) => {
          if (!active) {
            URL.revokeObjectURL(url);
            return;
          }
          createdUrl = url;
          setBlobUrl(url);
        })
        .catch((err) => {
          if (active) setError(err.message || 'Failed to load PDF preview.');
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    } else {
      setBlobUrl(null);
      setError(null);
    }

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [isOpen, applicationId]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={filename || 'Resume Preview'}
      maxWidth="900px"
    >
      {isLoading ? (
        <LoadingSpinner message="Loading PDF preview..." />
      ) : error ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--status-rejected-text)' }}>
          {error}
        </div>
      ) : blobUrl ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <iframe
            src={`${blobUrl}#view=FitH`}
            title={filename || 'Resume PDF'}
            style={{
              width: '100%',
              height: '72vh',
              border: '2px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              backgroundColor: '#ffffff',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            {applicationId !== null && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Download size={14} />}
                onClick={handleDownload}
              >
                Download PDF
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
};
