import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, Download, Trash2, CheckCircle2, AlertCircle, Eye } from 'lucide-react';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { ResumeMetadata } from '../../types/resume';
import { resumeApi } from '../../api/resume';

interface ResumeUploaderProps {
  resume: ResumeMetadata | null;
  onUpload: (file: File) => Promise<void>;
  onDownload: () => Promise<void>;
  onDelete: () => Promise<void>;
  isUploading: boolean;
  isDownloading: boolean;
  isDeleting: boolean;
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ResumeUploader: React.FC<ResumeUploaderProps> = ({
  resume,
  onUpload,
  onDownload,
  onDelete,
  isUploading,
  isDownloading,
  isDeleting,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const handleMasterPreview = async () => {
    setIsPreviewLoading(true);
    try {
      const url = await resumeApi.fetchMasterResumeBlobUrl();
      setPreviewUrl(url);
    } catch (err: any) {
      setValidationError(err.message || 'Could not load preview.');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const closeMasterPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setValidationError(null);

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setValidationError('Only PDF files are allowed. Please select a valid .pdf document.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setValidationError('File size exceeds 5 MB. Please select a smaller PDF.');
      return;
    }

    await onUpload(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '720px' }}>
      {/* Current Resume Status Card */}
      {resume ? (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '2px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.5rem',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#dc2626',
                }}
              >
                <FileText size={26} />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <h4 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>
                    Active Resume
                  </h4>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontSize: '0.75rem',
                      color: '#059669',
                      fontWeight: 600,
                    }}
                  >
                    <CheckCircle2 size={13} /> Stored on Server
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '0.85rem',
                    color: 'var(--text-muted)',
                    wordBreak: 'break-all',
                    marginTop: '0.2rem',
                  }}
                >
                  {resume.filename}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleMasterPreview}
                isLoading={isPreviewLoading}
                leftIcon={<Eye size={15} />}
              >
                Preview
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onDownload}
                isLoading={isDownloading}
                leftIcon={<Download size={15} />}
              >
                Download PDF
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteConfirm(true)}
                style={{ color: '#e11d48' }}
                leftIcon={<Trash2 size={15} />}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '2px dashed var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: '2rem',
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          <FileText size={36} color="#94a3b8" style={{ marginBottom: '0.75rem' }} />
          <h4 style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
            No resume uploaded yet
          </h4>
          <p style={{ fontSize: '0.85rem' }}>
            Upload your master PDF resume to keep it organized and ready for applications.
          </p>
        </div>
      )}

      {/* Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        style={{
          border: `2px dashed ${dragOver ? 'var(--primary)' : 'var(--border-subtle)'}`,
          backgroundColor: dragOver ? 'var(--primary-light)' : 'var(--bg-card)',
          borderRadius: 'var(--radius-xl)',
          padding: '3rem 2rem',
          textAlign: 'center',
          transition: 'all var(--transition-fast)',
          cursor: 'pointer',
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFile(e.target.files[0]);
            }
          }}
        />

        <div
          style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            backgroundColor: 'var(--bg-subtle)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--primary)',
            marginBottom: '1rem',
          }}
        >
          <UploadCloud size={28} />
        </div>

        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
          {resume ? 'Upload to replace current resume' : 'Upload your resume PDF'}
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
          Drag and drop your file here, or click to browse.
        </p>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', marginTop: '0.5rem' }}>
          PDF format only • Maximum file size: 5 MB
        </p>

        <div style={{ marginTop: '1.25rem' }}>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            isLoading={isUploading}
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
          >
            {isUploading ? 'Uploading...' : 'Select PDF File'}
          </Button>
        </div>
      </div>

      {validationError && (
        <div
          style={{
            backgroundColor: 'var(--status-rejected-bg)',
            border: '1px solid var(--status-rejected-border)',
            color: 'var(--status-rejected-text)',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.85rem',
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{validationError}</span>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={async () => {
          await onDelete();
          setShowDeleteConfirm(false);
        }}
        title="Delete Resume"
        message="Are you sure you want to delete your resume from the server? This action cannot be undone."
        confirmText="Delete Resume"
        isLoading={isDeleting}
      />

      <Modal
        isOpen={previewUrl !== null}
        onClose={closeMasterPreview}
        title={resume?.filename || 'Master Resume'}
        maxWidth="900px"
      >
        {previewUrl && (
          <iframe
            src={`${previewUrl}#view=FitH`}
            title="Master Resume Preview"
            style={{
              width: '100%',
              height: '72vh',
              border: '2px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              backgroundColor: '#ffffff',
            }}
          />
        )}
      </Modal>
    </div>
  );
};
