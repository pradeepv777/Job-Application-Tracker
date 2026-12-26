import React, { useState } from 'react';
import { ApplicationRead } from '../../types/application';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ArrowUpDown, ArrowUp, ArrowDown, Eye, Edit2, Trash2, ChevronLeft, ChevronRight, FileText, Download } from 'lucide-react';
import { resumeApi, getResumeDisplayName } from '../../api/resume';
import { ResumePreviewModal } from './ResumePreviewModal';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';

interface ApplicationTableProps {
  applications: ApplicationRead[];
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
  onPageChange: (newPage: number) => void;
  onSortChange: (column: 'id' | 'company' | 'role' | 'salary' | 'status') => void;
  onView: (app: ApplicationRead) => void;
  onEdit: (app: ApplicationRead) => void;
  onDelete: (app: ApplicationRead) => void;
}

export const ApplicationTable: React.FC<ApplicationTableProps> = ({
  applications,
  page,
  totalPages,
  total,
  limit,
  sortBy = 'id',
  order = 'asc',
  onPageChange,
  onSortChange,
  onView,
  onEdit,
  onDelete,
}) => {
  const [previewApp, setPreviewApp] = useState<ApplicationRead | null>(null);
  const { formatCurrency } = useCurrency();
  const { showError } = useToast();

  const handleDownload = async (app: ApplicationRead) => {
    try {
      await resumeApi.downloadApplicationResume(
        app.id,
        getResumeDisplayName(app.resume_path) || `${app.company}_resume.pdf`
      );
    } catch (err: any) {
      showError('Download failed', err.message || 'Could not download resume.');
    }
  };

  const renderSortIcon = (column: 'id' | 'company' | 'role' | 'salary' | 'status') => {
    if (sortBy !== column) {
      return <ArrowUpDown size={14} style={{ opacity: 0.4, marginLeft: '4px' }} />;
    }
    return order === 'asc' ? (
      <ArrowUp size={14} style={{ marginLeft: '4px', color: 'var(--primary)' }} />
    ) : (
      <ArrowDown size={14} style={{ marginLeft: '4px', color: 'var(--primary)' }} />
    );
  };

  return (
    <div className="table-container">
      <div style={{ overflowX: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th
                className="sortable"
                onClick={() => onSortChange('id')}
                style={{ width: '80px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  ID {renderSortIcon('id')}
                </div>
              </th>
              <th
                className="sortable"
                onClick={() => onSortChange('company')}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  Company {renderSortIcon('company')}
                </div>
              </th>
              <th
                className="sortable"
                onClick={() => onSortChange('role')}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  Role {renderSortIcon('role')}
                </div>
              </th>
              <th
                className="sortable"
                onClick={() => onSortChange('salary')}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  Salary {renderSortIcon('salary')}
                </div>
              </th>
              <th
                className="sortable"
                onClick={() => onSortChange('status')}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  Status {renderSortIcon('status')}
                </div>
              </th>
              <th>Resume</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app.id}>
                <td style={{ color: 'var(--text-subtle)', fontWeight: 500 }}>
                  #{app.id}
                </td>
                <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                  {app.company}
                </td>
                <td style={{ color: 'var(--text-muted)' }}>{app.role}</td>
                <td style={{ fontWeight: 500 }}>{formatCurrency(app.salary)}</td>
                <td>
                  <Badge status={app.status} />
                </td>
                <td>
                  {app.resume_path ? (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ height: '28px', padding: '0 0.6rem', fontSize: '0.75rem' }}
                        onClick={() => setPreviewApp(app)}
                        title={`Preview ${getResumeDisplayName(app.resume_path)}`}
                      >
                        <FileText size={13} />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        className="btn-icon btn-ghost"
                        style={{ width: '28px', height: '28px' }}
                        onClick={() => handleDownload(app)}
                        title={`Download ${getResumeDisplayName(app.resume_path)}`}
                        aria-label="Download resume"
                      >
                        <Download size={13} />
                      </button>
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>-</span>
                  )}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                    <button
                      className="btn-icon btn-ghost"
                      onClick={() => onView(app)}
                      title="View Details"
                      aria-label="View Details"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      className="btn-icon btn-ghost"
                      onClick={() => onEdit(app)}
                      title="Edit Application"
                      aria-label="Edit Application"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      className="btn-icon btn-ghost"
                      onClick={() => onDelete(app)}
                      style={{ color: '#e11d48' }}
                      title="Delete Application"
                      aria-label="Delete Application"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-pagination">
        <div>
          Showing {Math.min((page - 1) * limit + 1, total)} to{' '}
          {Math.min(page * limit, total)} of {total} applications
        </div>
        <div className="pagination-controls">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            leftIcon={<ChevronLeft size={16} />}
          >
            Previous
          </Button>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, padding: '0 0.5rem' }}>
            Page {page} of {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            rightIcon={<ChevronRight size={16} />}
          >
            Next
          </Button>
        </div>
      </div>

      <ResumePreviewModal
        applicationId={previewApp?.id ?? null}
        filename={getResumeDisplayName(previewApp?.resume_path) || 'Resume.pdf'}
        isOpen={previewApp !== null}
        onClose={() => setPreviewApp(null)}
      />
    </div>
  );
};
