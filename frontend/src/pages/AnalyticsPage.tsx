import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { analyticsApi } from '../api/analytics';
import { applicationsApi } from '../api/applications';
import { AnalyticsData } from '../types/analytics';
import { ApplicationRead } from '../types/application';
import { SalaryBreakdown } from '../components/analytics/SalaryBreakdown';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import {
  TrendingUp,
  CalendarCheck,
  Award,
  BarChart2,
  RefreshCw,
  Clock,
  CheckCircle2,
  Calendar,
  Download,
} from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [applications, setApplications] = useState<ApplicationRead[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const { showSuccess, showError } = useToast();
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const res = await applicationsApi.getApplications({ page: 1, limit: 100, sort_by: 'id', order: 'asc' });
      const headers = ['ID', 'Company', 'Role', 'Salary', 'Status'];
      const rows = res.items.map((app) => [
        app.id,
        `"${app.company.replace(/"/g, '""')}"`,
        `"${app.role.replace(/"/g, '""')}"`,
        app.salary,
        app.status,
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'careertrack-applications.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSuccess('CSV exported', `Downloaded ${res.items.length} applications.`);
    } catch (err: any) {
      showError('Export failed', err.message || 'Could not export applications.');
    } finally {
      setIsExporting(false);
    }
  };

  const fetchAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [res, appsRes] = await Promise.all([
        analyticsApi.getAnalytics(),
        applicationsApi.getApplications({ page: 1, limit: 100, sort_by: 'id', order: 'desc' }),
      ]);
      setData(res);
      setApplications(appsRes.items);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics.');
      showError('Analytics Sync Failed', err.message);
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  const roleBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const app of applications) {
      const key = app.role.trim();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([role, count]) => ({ role, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [applications]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (isLoading && !data) {
    return <LoadingSpinner message="Calculating pipeline metrics..." />;
  }

  if (error && !data) {
    return (
      <div
        style={{
          padding: '3rem',
          textAlign: 'center',
          backgroundColor: 'var(--bg-card)',
          borderRadius: 'var(--radius-lg)',
          border: '2px solid var(--border-subtle)',
        }}
      >
        <p style={{ color: '#e11d48', fontWeight: 600, marginBottom: '1rem' }}>{error}</p>
        <button className="btn btn-primary" onClick={fetchAnalytics}>
          Retry
        </button>
      </div>
    );
  }

  const apps = data?.applications;
  const interviews = data?.interviews;

  return (
    <div>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.75rem',
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Pipeline Analytics
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Comprehensive salary statistics, conversion rates, and interview efficiency.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleExportCsv}
            disabled={isExporting}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Download size={14} />
            <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={fetchAnalytics}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Salary Section */}
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-main)' }}>
              Salary Benchmark
            </h3>
            <SalaryBreakdown salary={data.salary} />
          </div>

          {/* Success Rate & Interview Funnel */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {/* Offer Success Rate Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Offer Conversion Rate</h3>
                <Award size={20} color="#059669" />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', padding: '1rem 0' }}>
                {/* Visual Gauge */}
                <div style={{ position: 'relative', width: '120px', height: '120px', flexShrink: 0 }}>
                  <svg width="120" height="120" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke="var(--bg-subtle)"
                      strokeWidth="14"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke="#0d9488"
                      strokeWidth="14"
                      strokeDasharray={`${(data.success_rate / 100) * 301.6} 301.6`}
                      strokeLinecap="round"
                      style={{
                        transform: 'rotate(-90deg)',
                        transformOrigin: '50% 50%',
                        transition: 'stroke-dasharray 0.5s ease',
                      }}
                    />
                  </svg>
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.3rem',
                      fontWeight: 700,
                      color: 'var(--text-main)',
                    }}
                  >
                    {data.success_rate}%
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {apps?.offer || 0} Offers / {apps?.total || 0} Total
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.35rem', lineHeight: '1.5' }}>
                    Calculated strictly as offers divided by total applications submitted.
                  </p>
                </div>
              </div>
            </div>

            {/* Interview Activity Stats */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Interview Velocity</h3>
                <CalendarCheck size={20} color="#7c3aed" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
                <div style={{ padding: '0.75rem 1rem', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    <Calendar size={13} /> Total Interviews
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.25rem' }}>
                    {interviews?.total || 0}
                  </div>
                </div>

                <div style={{ padding: '0.75rem 1rem', backgroundColor: 'var(--status-applied-bg)', border: '1px solid var(--status-applied-border)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--status-applied-text)', fontSize: '0.75rem' }}>
                    <Clock size={13} /> Scheduled
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--status-applied-text)', marginTop: '0.25rem' }}>
                    {interviews?.scheduled || 0}
                  </div>
                </div>

                <div style={{ padding: '0.75rem 1rem', backgroundColor: 'var(--status-offer-bg)', border: '1px solid var(--status-offer-border)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--status-offer-text)', fontSize: '0.75rem' }}>
                    <CheckCircle2 size={13} /> Completed
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--status-offer-text)', marginTop: '0.25rem' }}>
                    {interviews?.completed || 0}
                  </div>
                </div>

                <div style={{ padding: '0.75rem 1rem', backgroundColor: 'var(--status-interview-bg)', border: '1px solid var(--status-interview-border)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--status-interview-text)', fontSize: '0.75rem' }}>
                    <TrendingUp size={13} /> Upcoming
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--status-interview-text)', marginTop: '0.25rem' }}>
                    {interviews?.upcoming || 0}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Application Status Distribution Breakdown */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Application Status Distribution</h3>
              <BarChart2 size={20} color="var(--text-muted)" />
            </div>

            {apps && apps.total > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '0.5rem' }}>
                {/* Horizontal Progress Bar */}
                <div
                  style={{
                    height: '14px',
                    width: '100%',
                    backgroundColor: 'var(--bg-subtle)',
                    borderRadius: '9999px',
                    overflow: 'hidden',
                    display: 'flex',
                  }}
                >
                  <div
                    style={{
                      width: `${(apps.applied / apps.total) * 100}%`,
                      backgroundColor: '#3b82f6',
                      transition: 'width 0.4s ease',
                    }}
                    title={`Applied: ${apps.applied}`}
                  />
                  <div
                    style={{
                      width: `${(apps.interview / apps.total) * 100}%`,
                      backgroundColor: '#8b5cf6',
                      transition: 'width 0.4s ease',
                    }}
                    title={`Interview: ${apps.interview}`}
                  />
                  <div
                    style={{
                      width: `${(apps.offer / apps.total) * 100}%`,
                      backgroundColor: '#10b981',
                      transition: 'width 0.4s ease',
                    }}
                    title={`Offer: ${apps.offer}`}
                  />
                  <div
                    style={{
                      width: `${(apps.rejected / apps.total) * 100}%`,
                      backgroundColor: '#f43f5e',
                      transition: 'width 0.4s ease',
                    }}
                    title={`Rejected: ${apps.rejected}`}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: '#3b82f6' }} />
                    <span style={{ fontSize: '0.85rem' }}>Applied: <strong>{apps.applied}</strong></span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: '#8b5cf6' }} />
                    <span style={{ fontSize: '0.85rem' }}>Interview: <strong>{apps.interview}</strong></span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: '#10b981' }} />
                    <span style={{ fontSize: '0.85rem' }}>Offer: <strong>{apps.offer}</strong></span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: '#f43f5e' }} />
                    <span style={{ fontSize: '0.85rem' }}>Rejected: <strong>{apps.rejected}</strong></span>
                  </div>
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No application data available yet.
              </p>
            )}
          </div>

          {/* Applications by Job Role (Bar Chart) */}
          {roleBreakdown.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Applications by Job Role</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Top {roleBreakdown.length} roles
                </span>
              </div>

              <div className="funnel-list">
                {roleBreakdown.map((item) => {
                  const maxCount = roleBreakdown[0].count || 1;
                  const pct = Math.round((item.count / maxCount) * 100);
                  return (
                    <div key={item.role} className="funnel-row">
                      <div className="funnel-row-head">
                        <span className="funnel-row-label">{item.role}</span>
                        <span className="funnel-row-value">{item.count}</span>
                      </div>
                      <div className="funnel-track">
                        <div
                          className="funnel-fill"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: 'var(--accent)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pipeline Stage Funnel */}
          {apps && apps.total > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Pipeline Stage Funnel</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {Math.round(((apps.interview + apps.offer) / apps.total) * 100)}% reached interview+
                </span>
              </div>

              <div className="funnel-list">
                {[
                  {
                    label: 'Submitted applications',
                    count: apps.total,
                    pct: 100,
                    color: '#111827',
                  },
                  {
                    label: 'Reached interview or offer',
                    count: apps.interview + apps.offer,
                    pct: Math.round(((apps.interview + apps.offer) / apps.total) * 100),
                    color: '#d97706',
                  },
                  {
                    label: 'Offers received',
                    count: apps.offer,
                    pct: Math.round((apps.offer / apps.total) * 100),
                    color: '#0d9488',
                  },
                ].map((stage) => (
                  <div key={stage.label} className="funnel-row">
                    <div className="funnel-row-head">
                      <span className="funnel-row-label">{stage.label}</span>
                      <span className="funnel-row-value">
                        {stage.count} ({stage.pct}%)
                      </span>
                    </div>
                    <div className="funnel-track">
                      <div
                        className="funnel-fill"
                        style={{
                          width: `${Math.max(stage.pct, stage.count > 0 ? 4 : 0)}%`,
                          backgroundColor: stage.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
