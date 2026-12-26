import React, { useState, useEffect, useCallback } from 'react';
import { applicationsApi } from '../api/applications';
import { interviewsApi } from '../api/interviews';
import { resumeApi } from '../api/resume';
import {
  ApplicationRead,
  ApplicationCreate,
  ApplicationUpdate,
  ApplicationQueryParams,
  ApplicationStatus,
} from '../types/application';
import { InterviewCreate } from '../types/interview';
import { ApplicationTable } from '../components/applications/ApplicationTable';
import { ApplicationFilters } from '../components/applications/ApplicationFilters';
import { ApplicationFormModal } from '../components/applications/ApplicationFormModal';
import { ApplicationDetailModal } from '../components/applications/ApplicationDetailModal';
import { InterviewFormModal } from '../components/interviews/InterviewFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { useCurrency, CURRENCY_OPTIONS, CurrencyCode } from '../context/CurrencyContext';
import { Briefcase, Plus, Table2, Columns3 } from 'lucide-react';

const BOARD_COLUMNS: { status: ApplicationStatus; label: string; dotColor: string }[] = [
  { status: 'Applied', label: 'Applied', dotColor: '#1d4ed8' },
  { status: 'Interview', label: 'Interview', dotColor: '#b45309' },
  { status: 'Offer', label: 'Offer', dotColor: '#047857' },
  { status: 'Rejected', label: 'Rejected', dotColor: '#b91c1c' },
];

export const ApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<ApplicationRead[]>([]);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(10);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');

  // Filters and Sorting
  const [search, setSearch] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [sortBy, setSortBy] = useState<'id' | 'company' | 'role' | 'salary' | 'status'>('id');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  // Loading & Error States
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modals & Dialogs
  const [isFormModalOpen, setIsFormModalOpen] = useState<boolean>(false);
  const [editingApp, setEditingApp] = useState<ApplicationRead | null>(null);
  const [deletingApp, setDeletingApp] = useState<ApplicationRead | null>(null);
  const [viewingAppId, setViewingAppId] = useState<number | null>(null);
  const [interviewApp, setInterviewApp] = useState<ApplicationRead | null>(null);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [draggedAppId, setDraggedAppId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<ApplicationStatus | null>(null);

  const { showSuccess, showError } = useToast();
  const { currency, setCurrency, formatCurrency: formatSalary } = useCurrency();

  const fetchApplications = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (viewMode === 'board') {
        const allItems = await applicationsApi.getAllApplications({
          search: search.trim() || undefined,
          sort_by: sortBy,
          order,
        });
        setApplications(allItems);
        setTotal(allItems.length);
        setTotalPages(1);
      } else {
        const params: ApplicationQueryParams = {
          page,
          limit,
          sort_by: sortBy,
          order,
        };
        if (search.trim()) params.search = search.trim();
        if (status) params.status = status;

        const res = await applicationsApi.getApplications(params);
        setApplications(res.items);
        setTotal(res.total);
        setTotalPages(res.total_pages);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch applications.');
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, search, status, sortBy, order, viewMode]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleSortChange = (column: 'id' | 'company' | 'role' | 'salary' | 'status') => {
    if (sortBy === column) {
      setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setOrder('asc');
    }
    setPage(1);
  };

  const handleSearchChange = useCallback((val: string) => {
    setSearch((prev) => {
      if (prev === val) return prev;
      setPage(1);
      return val;
    });
  }, []);

  const handleStatusChange = (val: string) => {
    setStatus(val);
    setPage(1);
  };

  const handleQuickStatusMove = async (app: ApplicationRead, nextStatus: ApplicationStatus) => {
    if (app.status === nextStatus) return;
    try {
      await applicationsApi.updateApplication(app.id, {
        company: app.company,
        role: app.role,
        salary: app.salary,
        status: nextStatus,
        job_description: app.job_description ?? null,
      });
      showSuccess('Status updated', `${app.company} moved to ${nextStatus}.`);
      fetchApplications();
    } catch (err: any) {
      showError('Update failed', err.message || 'Could not change status.');
    }
  };

  const handleCreateOrUpdate = async (formData: ApplicationCreate | ApplicationUpdate, resumeFile: File | null) => {
    setIsSubmitting(true);
    try {
      if (editingApp) {
        await applicationsApi.updateApplication(editingApp.id, formData);
        if (resumeFile) {
          await resumeApi.uploadApplicationResume(editingApp.id, resumeFile);
        }
        showSuccess(
          'Application updated',
          resumeFile
            ? `Saved changes and new resume for ${formData.company}.`
            : `Saved changes to ${formData.company}.`
        );
      } else {
        const created = await applicationsApi.createApplication(formData);
        if (resumeFile && created.id) {
          try {
            await resumeApi.uploadApplicationResume(created.id, resumeFile);
          } catch (uploadErr: any) {
            setIsFormModalOpen(false);
            setEditingApp(null);
            fetchApplications();
            showError(
              'Resume upload failed',
              `${formData.company} was created, but the PDF could not be uploaded: ${uploadErr.message || 'Invalid file.'}`
            );
            return;
          }
        }
        showSuccess(
          'Application added',
          resumeFile
            ? `Saved application and resume for ${formData.company}.`
            : `Saved application for ${formData.company}.`
        );
      }
      setIsFormModalOpen(false);
      setEditingApp(null);
      fetchApplications();
    } catch (err: any) {
      showError('Action failed', err.message || 'Could not save application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingApp) return;
    setIsSubmitting(true);
    try {
      await applicationsApi.deleteApplication(deletingApp.id);
      showSuccess('Application deleted', `Removed ${deletingApp.company} from your pipeline.`);
      setDeletingApp(null);
      fetchApplications();
    } catch (err: any) {
      showError('Deletion failed', err.message || 'Could not delete application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleScheduleInterview = async (interviewForm: InterviewCreate) => {
    setIsSubmitting(true);
    try {
      await interviewsApi.createInterview(interviewForm);
      showSuccess('Interview scheduled', `Round "${interviewForm.round}" scheduled.`);
      setInterviewApp(null);
      fetchApplications();
    } catch (err: any) {
      showError('Scheduling failed', err.message || 'Could not schedule interview.');
    } finally {
      setIsSubmitting(false);
    }
  };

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
          <div style={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.12em', color: 'var(--text-subtle)', marginBottom: '0.25rem' }}>
            APPLICATION WORKSPACE
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.03em' }}>
            Job applications
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Track opportunities from first application to final decision.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            aria-label="Select currency"
            className="filter-select"
            style={{ height: '36px', fontSize: '0.82rem', fontWeight: 600, padding: '0 0.65rem' }}
          >
            {CURRENCY_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="view-switcher" role="group" aria-label="View mode">
          <button
            type="button"
            className={`view-switcher-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
          >
            <Table2 size={15} />
            <span>Table</span>
          </button>
          <button
            type="button"
            className={`view-switcher-btn ${viewMode === 'board' ? 'active' : ''}`}
            onClick={() => setViewMode('board')}
          >
            <Columns3 size={15} />
            <span>Board</span>
          </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <ApplicationFilters
          search={search}
          status={status}
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
          onAddNew={() => {
            setEditingApp(null);
            setIsFormModalOpen(true);
          }}
        />

        {isLoading ? (
          <LoadingSpinner message="Fetching applications..." />
        ) : error ? (
          <div className="card" style={{ padding: '2rem', textAlign: 'center', color: '#be123c' }}>
            <p style={{ fontWeight: 600, marginBottom: '0.75rem' }}>{error}</p>
            <button className="btn btn-secondary btn-sm" onClick={fetchApplications}>
              Try again
            </button>
          </div>
        ) : applications.length === 0 ? (
          search || status ? (
            <EmptyState
              icon={<Briefcase size={28} />}
              title="No matching applications"
              description="Try adjusting your search keyword or status filter to see other applications."
              actionText="Clear filters"
              onAction={() => {
                setSearch('');
                setStatus('');
                setPage(1);
              }}
            />
          ) : (
            <EmptyState
              icon={<Briefcase size={28} />}
              title="No applications yet"
              description="Start tracking your career opportunities by adding your first job application."
              actionText="Add application"
              actionIcon={<Plus size={16} />}
              onAction={() => {
                setEditingApp(null);
                setIsFormModalOpen(true);
              }}
            />
          )
        ) : viewMode === 'table' ? (
          <ApplicationTable
            applications={applications}
            page={page}
            totalPages={totalPages}
            total={total}
            limit={limit}
            sortBy={sortBy}
            order={order}
            onPageChange={(newPage) => setPage(newPage)}
            onSortChange={handleSortChange}
            onView={(app) => setViewingAppId(app.id)}
            onEdit={(app) => {
              setEditingApp(app);
              setIsFormModalOpen(true);
            }}
            onDelete={(app) => setDeletingApp(app)}
          />
        ) : (
          <div className="kanban-board">
            {BOARD_COLUMNS.map((col) => {
              const items = applications.filter((a) => a.status === col.status);
              const isDropTarget = dragOverCol === col.status;
              return (
                <div
                  key={col.status}
                  className={`kanban-column ${isDropTarget ? 'drag-over' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverCol !== col.status) setDragOverCol(col.status);
                  }}
                  onDragLeave={() => {
                    if (dragOverCol === col.status) setDragOverCol(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverCol(null);
                    if (draggedAppId === null) return;
                    const draggedApp = applications.find((a) => a.id === draggedAppId);
                    setDraggedAppId(null);
                    if (draggedApp && draggedApp.status !== col.status) {
                      handleQuickStatusMove(draggedApp, col.status);
                    }
                  }}
                >
                  <div className="kanban-col-header">
                    <div className="kanban-col-title">
                      <span className="kanban-col-dot" style={{ backgroundColor: col.dotColor }} />
                      <span>{col.label}</span>
                    </div>
                    <span className="kanban-col-count">{items.length}</span>
                  </div>

                  {items.length === 0 ? (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-subtle)', padding: '1rem 0.25rem' }}>
                      Drop cards here or move via dropdown.
                    </div>
                  ) : (
                    items.map((app) => (
                      <div
                        key={app.id}
                        className="kanban-card"
                        draggable
                        onDragStart={() => setDraggedAppId(app.id)}
                        onDragEnd={() => {
                          setDraggedAppId(null);
                          setDragOverCol(null);
                        }}
                      >
                        <div>
                          <div
                            className="kanban-card-company"
                            onClick={() => setViewingAppId(app.id)}
                          >
                            {app.company}
                          </div>
                          <div className="kanban-card-role">{app.role}</div>
                        </div>

                        <div className="kanban-card-meta">
                          <span className="kanban-card-salary">{formatSalary(app.salary)}</span>
                          <select
                            className="kanban-status-select"
                            aria-label={`Change status for ${app.company}`}
                            value={app.status}
                            onChange={(e) => handleQuickStatusMove(app, e.target.value as ApplicationStatus)}
                          >
                            {BOARD_COLUMNS.map((opt) => (
                              <option key={opt.status} value={opt.status}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <ApplicationFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingApp(null);
        }}
        onSubmit={handleCreateOrUpdate}
        initialData={editingApp}
        isLoading={isSubmitting}
      />

      {/* Application Detail Modal with Linked Interviews */}
      <ApplicationDetailModal
        applicationId={viewingAppId}
        isOpen={viewingAppId !== null}
        onClose={() => setViewingAppId(null)}
        onScheduleInterview={(app) => {
          setInterviewApp(app);
        }}
      />

      {/* Schedule Interview Modal from Application View */}
      <InterviewFormModal
        isOpen={interviewApp !== null}
        defaultApplicationId={interviewApp?.id}
        onClose={() => setInterviewApp(null)}
        onSubmit={handleScheduleInterview}
        isLoading={isSubmitting}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deletingApp !== null}
        onClose={() => setDeletingApp(null)}
        onConfirm={handleDelete}
        title="Delete application"
        message={`Delete the application for "${deletingApp?.role} at ${deletingApp?.company}"? All related interviews will also be affected.`}
        confirmText="Delete"
        isLoading={isSubmitting}
      />
    </div>
  );
};
