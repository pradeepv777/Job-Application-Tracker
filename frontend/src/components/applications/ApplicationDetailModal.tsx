import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { applicationsApi } from '../../api/applications';
import { interviewsApi } from '../../api/interviews';
import { resumeApi, getResumeDisplayName, AtsMatchResult } from '../../api/resume';
import { ResumePreviewModal } from './ResumePreviewModal';
import { useToast } from '../../context/ToastContext';
import { useCurrency } from '../../context/CurrencyContext';
import { ApplicationRead } from '../../types/application';
import { InterviewRead } from '../../types/interview';
import { Calendar, Clock, User, Plus, FileText, Download, Upload, Trash2, Eye, Sparkles } from 'lucide-react';

interface ApplicationDetailModalProps {
  applicationId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onScheduleInterview?: (app: ApplicationRead) => void;
}

export const ApplicationDetailModal: React.FC<ApplicationDetailModalProps> = ({
  applicationId,
  isOpen,
  onClose,
  onScheduleInterview,
}) => {
  const [app, setApp] = useState<ApplicationRead | null>(null);
  const [interviews, setInterviews] = useState<InterviewRead[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isResumeBusy, setIsResumeBusy] = useState<boolean>(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  const [atsResult, setAtsResult] = useState<AtsMatchResult | null>(null);
  const [isAtsLoading, setIsAtsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { showSuccess, showError } = useToast();
  const { formatCurrency } = useCurrency();

  useEffect(() => {
    if (isOpen && applicationId) {
      setIsLoading(true);
      setError(null);
      Promise.all([
        applicationsApi.getApplication(applicationId),
        interviewsApi.getApplicationInterviews(applicationId),
      ])
        .then(([appData, interviewsData]) => {
          setApp(appData);
          setInterviews(interviewsData);
        })
        .catch((err) => {
          setError(err.message || 'Failed to load application details.');
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setApp(null);
      setInterviews([]);
      setAtsResult(null);
    }
  }, [isOpen, applicationId]);

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !app) return;
    if (file.type !== 'application/pdf') {
      showError('Invalid file', 'Only PDF files are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showError('File too large', 'Resume must be 5 MB or smaller.');
      return;
    }
    setIsResumeBusy(true);
    try {
      const res = await resumeApi.uploadApplicationResume(app.id, file);
      setApp({ ...app, resume_path: res.resume_path || res.filename });
      setAtsResult(null);
      showSuccess('Resume uploaded', `Attached ${file.name} to ${app.company}.`);
    } catch (err: any) {
      showError('Upload failed', err.message || 'Could not upload resume.');
    } finally {
      setIsResumeBusy(false);
    }
  };

  const handleResumeDownload = async () => {
    if (!app) return;
    setIsResumeBusy(true);
    try {
      await resumeApi.downloadApplicationResume(app.id, getResumeDisplayName(app.resume_path) || `${app.company}_resume.pdf`);
    } catch (err: any) {
      showError('Download failed', err.message || 'Could not download resume.');
    } finally {
      setIsResumeBusy(false);
    }
  };

  const handleResumeDelete = async () => {
    if (!app) return;
    setIsResumeBusy(true);
    try {
      await resumeApi.deleteApplicationResume(app.id);
      setApp({ ...app, resume_path: null });
      setAtsResult(null);
      showSuccess('Resume removed', `Deleted resume for ${app.company}.`);
    } catch (err: any) {
      showError('Delete failed', err.message || 'Could not delete resume.');
    } finally {
      setIsResumeBusy(false);
    }
  };

  const handleComputeAts = async () => {
    if (!app) return;
    setIsAtsLoading(true);
    try {
      const res = await resumeApi.getAtsMatch(app.id);
      setAtsResult(res);
    } catch (err: any) {
      showError('ATS Match', err.message || 'Could not compute ATS match.');
    } finally {
      setIsAtsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={app ? `${app.company} - Application Details` : 'Application Details'}
      maxWidth="620px"
    >
      {isLoading ? (
        <LoadingSpinner message="Fetching details..." />
      ) : error ? (
        <div style={{ color: '#e11d48', padding: '1rem', textAlign: 'center' }}>
          {error}
        </div>
      ) : app ? (
        <div>
          {/* Metadata Card */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '1rem',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              padding: '1.15rem',
              borderRadius: 'var(--radius-lg)',
              marginBottom: '1.5rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                Application ID
              </div>
              <div className="tabular-num" style={{ fontWeight: 600, fontSize: '0.95rem', marginTop: '0.15rem' }}>#{app.id}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                Job title
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.95rem', marginTop: '0.15rem' }}>{app.role}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                Salary
              </div>
              <div className="tabular-num" style={{ fontWeight: 600, fontSize: '0.95rem', marginTop: '0.15rem' }}>
                {formatCurrency(app.salary)}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                Status
              </div>
              <div style={{ marginTop: '0.2rem' }}>
                <Badge status={app.status} />
              </div>
            </div>
          </div>

          {/* Dedicated Application Resume */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
              padding: '0.9rem 1.1rem',
              borderRadius: 'var(--radius-md)',
              border: '2px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-card)',
              marginBottom: '1.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
              <FileText size={16} color="var(--accent)" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Application resume
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {app.resume_path ? getResumeDisplayName(app.resume_path) : 'No resume attached yet'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              {app.resume_path && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsPreviewOpen(true)}
                    disabled={isResumeBusy}
                    leftIcon={<Eye size={13} />}
                  >
                    Preview
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleResumeDownload}
                    disabled={isResumeBusy}
                    leftIcon={<Download size={13} />}
                  >
                    Download
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResumeDelete}
                    disabled={isResumeBusy}
                    style={{ color: 'var(--status-rejected-text)' }}
                    leftIcon={<Trash2 size={13} />}
                  >
                    Remove
                  </Button>
                </>
              )}
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  height: '34px',
                  padding: '0 0.8rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '2px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-main)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: isResumeBusy ? 'not-allowed' : 'pointer',
                }}
              >
                <Upload size={13} />
                <span>{app.resume_path ? 'Replace' : 'Upload PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleResumeUpload}
                  disabled={isResumeBusy}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </div>

          {/* ATS Keyword Match */}
          {app.resume_path && app.job_description && (
            <div
              style={{
                padding: '0.9rem 1.1rem',
                borderRadius: 'var(--radius-md)',
                border: '2px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-subtle)',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.86rem' }}>
                  <Sparkles size={15} color="var(--accent)" />
                  <span>ATS Resume Keyword Match</span>
                </div>
                <Button variant="secondary" size="sm" onClick={handleComputeAts} isLoading={isAtsLoading}>
                  {atsResult ? `Score: ${atsResult.match_score}%` : 'Check Match'}
                </Button>
              </div>

              {atsResult && (
                <div style={{ marginTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div className="funnel-track">
                    <div
                      className="funnel-fill"
                      style={{
                        width: `${atsResult.match_score}%`,
                        backgroundColor: atsResult.match_score >= 60 ? '#16a34a' : '#d97706',
                      }}
                    />
                  </div>
                  {atsResult.matched_keywords.length > 0 && (
                    <div style={{ fontSize: '0.76rem', color: '#15803d' }}>
                      <strong>Matched:</strong> {atsResult.matched_keywords.join(', ')}
                    </div>
                  )}
                  {atsResult.missing_keywords.length > 0 && (
                    <div style={{ fontSize: '0.76rem', color: '#b91c1c' }}>
                      <strong>Missing:</strong> {atsResult.missing_keywords.join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Application Timeline & Related Interviews */}
          <div style={{ marginTop: '1.5rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1rem',
              }}
            >
              <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Interview timeline ({interviews.length})
              </h4>
              {onScheduleInterview && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onScheduleInterview(app);
                  }}
                  leftIcon={<Plus size={14} />}
                >
                  Schedule interview
                </Button>
              )}
            </div>

            {interviews.length === 0 ? (
              <div
                style={{
                  padding: '2rem 1rem',
                  textAlign: 'center',
                  backgroundColor: 'var(--bg-card)',
                  border: '1px dashed var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                }}
              >
                No interviews scheduled for this application yet.
              </div>
            ) : (
              <div className="timeline-list">
                {interviews.map((item) => (
                  <div
                    key={item.id}
                    className="timeline-item"
                    style={{
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.9rem 1.1rem',
                      backgroundColor: 'var(--bg-card)',
                    }}
                  >
                    <span className="timeline-dot" aria-hidden="true" />
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: '0.5rem',
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                        {item.round}
                      </span>
                      <Badge status={item.result} />
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '1.25rem',
                        fontSize: '0.8rem',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Calendar size={14} />
                        <span>{item.date}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Clock size={14} />
                        <span>{item.time}</span>
                      </div>
                      {item.interviewer && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <User size={14} />
                          <span>{item.interviewer}</span>
                        </div>
                      )}
                    </div>

                    {item.notes && (
                      <div
                        style={{
                          marginTop: '0.6rem',
                          fontSize: '0.8rem',
                          color: 'var(--text-muted)',
                          backgroundColor: 'var(--bg-subtle)',
                          padding: '0.5rem 0.75rem',
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.4rem',
                        }}
                      >
                        <FileText size={13} style={{ marginTop: '2px', flexShrink: 0 }} />
                        <span>{item.notes}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="modal-actions">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>

          <ResumePreviewModal
            applicationId={app.id}
            filename={getResumeDisplayName(app.resume_path) || `${app.company}_resume.pdf`}
            isOpen={isPreviewOpen}
            onClose={() => setIsPreviewOpen(false)}
          />
        </div>
      ) : null}
    </Modal>
  );
};
