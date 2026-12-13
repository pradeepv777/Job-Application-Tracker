import React, { useState, useEffect, useCallback } from 'react';
import { applicationsApi } from '../api/applications';
import { interviewsApi } from '../api/interviews';
import { ApplicationRead } from '../types/application';
import { InterviewRead, InterviewCreate, InterviewUpdate } from '../types/interview';
import { InterviewCard } from '../components/interviews/InterviewCard';
import { InterviewFormModal } from '../components/interviews/InterviewFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Button } from '../components/ui/Button';
import { useToast } from '../context/ToastContext';
import { CalendarCheck, Plus, Clock, CheckCircle, XCircle } from 'lucide-react';

interface EnrichedInterview extends InterviewRead {
  company: string;
  role: string;
}

export const InterviewsPage: React.FC = () => {
  const [interviews, setInterviews] = useState<EnrichedInterview[]>([]);
  const [applications, setApplications] = useState<ApplicationRead[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Active filter tab
  const [activeTab, setActiveTab] = useState<'all' | 'scheduled' | 'completed' | 'cancelled'>('all');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingInterview, setEditingInterview] = useState<InterviewRead | null>(null);
  const [deletingInterview, setDeletingInterview] = useState<InterviewRead | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const { showSuccess, showError } = useToast();

  const fetchAllInterviews = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // 1. Fetch user's applications
      const appsRes = await applicationsApi.getApplications({ limit: 100 });
      const appsList = appsRes.items;
      setApplications(appsList);

      if (appsList.length === 0) {
        setInterviews([]);
        return;
      }

      // 2. Fetch interviews for each application using GET /interviews/application/{app_id}
      const interviewPromises = appsList.map(async (app) => {
        try {
          const list = await interviewsApi.getApplicationInterviews(app.id);
          return list.map((inv) => ({
            ...inv,
            company: app.company,
            role: app.role,
          }));
        } catch {
          return [];
        }
      });

      const results = await Promise.all(interviewPromises);
      const flattened = results.flat();

      // Sort by date (descending)
      flattened.sort((a, b) => new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${a.time}`).getTime());
      setInterviews(flattened);
    } catch (err: any) {
      setError(err.message || 'Failed to load interviews.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllInterviews();
  }, [fetchAllInterviews]);

  const handleCreateOrUpdate = async (formData: InterviewCreate | InterviewUpdate) => {
    setIsSubmitting(true);
    try {
      if (editingInterview) {
        await interviewsApi.updateInterview(editingInterview.id, formData as InterviewUpdate);
        showSuccess('Interview Updated', 'Saved interview details.');
      } else {
        await interviewsApi.createInterview(formData as InterviewCreate);
        showSuccess('Interview Scheduled', 'New interview session added.');
      }
      setIsFormOpen(false);
      setEditingInterview(null);
      fetchAllInterviews();
    } catch (err: any) {
      showError('Action Failed', err.message || 'Could not save interview.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingInterview) return;
    setIsSubmitting(true);
    try {
      await interviewsApi.deleteInterview(deletingInterview.id);
      showSuccess('Interview Removed', 'Deleted interview record.');
      setDeletingInterview(null);
      fetchAllInterviews();
    } catch (err: any) {
      showError('Deletion Failed', err.message || 'Could not delete interview.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered lists
  const scheduledInterviews = interviews.filter((i) => i.result === 'Scheduled');
  const completedInterviews = interviews.filter((i) => i.result === 'Completed');
  const cancelledInterviews = interviews.filter((i) => i.result === 'Cancelled');

  const displayedInterviews =
    activeTab === 'scheduled'
      ? scheduledInterviews
      : activeTab === 'completed'
      ? completedInterviews
      : activeTab === 'cancelled'
      ? cancelledInterviews
      : interviews;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.75rem',
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Interviews
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Track screening calls, coding rounds, and panel reviews.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            if (applications.length === 0) {
              showError('No Applications', 'Please create an application first before scheduling an interview.');
              return;
            }
            setEditingInterview(null);
            setIsFormOpen(true);
          }}
          leftIcon={<Plus size={16} />}
        >
          Schedule Interview
        </Button>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: '1.5rem',
        }}
      >
        <button
          onClick={() => setActiveTab('all')}
          style={{
            padding: '0.65rem 1.1rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            borderBottom: activeTab === 'all' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeTab === 'all' ? 'var(--primary)' : 'var(--text-muted)',
            cursor: 'pointer',
          }}
        >
          All ({interviews.length})
        </button>

        <button
          onClick={() => setActiveTab('scheduled')}
          style={{
            padding: '0.65rem 1.1rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            borderBottom: activeTab === 'scheduled' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeTab === 'scheduled' ? 'var(--primary)' : 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          <Clock size={14} color="#2563eb" />
          <span>Upcoming & Scheduled ({scheduledInterviews.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('completed')}
          style={{
            padding: '0.65rem 1.1rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            borderBottom: activeTab === 'completed' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeTab === 'completed' ? 'var(--primary)' : 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          <CheckCircle size={14} color="#059669" />
          <span>Completed ({completedInterviews.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('cancelled')}
          style={{
            padding: '0.65rem 1.1rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            borderBottom: activeTab === 'cancelled' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeTab === 'cancelled' ? 'var(--primary)' : 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          <XCircle size={14} color="#64748b" />
          <span>Cancelled ({cancelledInterviews.length})</span>
        </button>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Fetching interviews..." />
      ) : error ? (
        <div
          style={{
            padding: '2rem',
            textAlign: 'center',
            backgroundColor: 'var(--bg-card)',
            border: '2px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            color: 'var(--status-rejected-text)',
          }}
        >
          <p style={{ fontWeight: 600, marginBottom: '0.75rem' }}>{error}</p>
          <button className="btn btn-secondary btn-sm" onClick={fetchAllInterviews}>
            Try Again
          </button>
        </div>
      ) : displayedInterviews.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck size={28} />}
          title={
            activeTab === 'all'
              ? 'No interviews scheduled yet'
              : `No ${activeTab} interviews`
          }
          description={
            applications.length === 0
              ? 'You need to create at least one application before scheduling interviews.'
              : 'Add upcoming rounds, interviewers, and times to stay prepared.'
          }
          actionText={applications.length > 0 ? 'Schedule Interview' : undefined}
          onAction={() => {
            setEditingInterview(null);
            setIsFormOpen(true);
          }}
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.25rem' }}>
          {displayedInterviews.map((inv) => (
            <InterviewCard
              key={inv.id}
              interview={inv}
              companyName={inv.company}
              roleTitle={inv.role}
              onEdit={(item) => {
                setEditingInterview(item);
                setIsFormOpen(true);
              }}
              onDelete={(item) => setDeletingInterview(item)}
            />
          ))}
        </div>
      )}

      {/* Schedule / Edit Modal */}
      <InterviewFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingInterview(null);
        }}
        onSubmit={handleCreateOrUpdate}
        initialData={editingInterview}
        isLoading={isSubmitting}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={deletingInterview !== null}
        onClose={() => setDeletingInterview(null)}
        onConfirm={handleDelete}
        title="Delete Interview"
        message={`Are you sure you want to delete the round "${deletingInterview?.round}"? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isSubmitting}
      />
    </div>
  );
};
