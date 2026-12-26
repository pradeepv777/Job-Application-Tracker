import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { analyticsApi } from '../api/analytics';
import { applicationsApi } from '../api/applications';
import { AnalyticsData } from '../types/analytics';
import { ApplicationRead } from '../types/application';
import { SalaryBreakdown } from '../components/analytics/SalaryBreakdown';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { RefreshCw, Download } from 'lucide-react';

const csvCell = (value: string | number): string => {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
};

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
      const allApps = await applicationsApi.getAllApplications({ sort_by: 'id', order: 'asc' });
      const headers = ['ID', 'Company', 'Role', 'Salary', 'Status'];
      const rows = allApps.map((app) => [
        app.id,
        csvCell(app.company),
        csvCell(app.role),
        app.salary,
        csvCell(app.status),
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'joblog-applications.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSuccess('CSV exported', `Downloaded ${allApps.length} applications.`);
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
      const [res, allApps] = await Promise.all([
        analyticsApi.getAnalytics(),
        applicationsApi.getAllApplications({ sort_by: 'id', order: 'desc' }),
      ]);
      setData(res);
      setApplications(allApps);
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
          <div style={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.12em', color: 'var(--text-subtle)', marginBottom: '0.25rem' }}>
            PIPELINE PERFORMANCE
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.03em' }}>
            Pipeline Analytics
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            See where you&apos;re gaining traction and what your opportunities are worth.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={fetchAnalytics}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>

          <button
            className="btn btn-sm"
            onClick={handleExportCsv}
            disabled={isExporting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: 'var(--accent)',
              color: 'var(--text-light)',
              border: '1px solid var(--accent)',
            }}
          >
            <Download size={14} />
            <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Top 3-column summary row (matches Figma Analytics) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.25rem' }}>
            {/* Salary Benchmark Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Salary benchmark</h3>
              </div>
              <SalaryBreakdown salary={data.salary} />
            </div>

            {/* Offer Conversion Rate Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Offer conversion rate</h3>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', padding: '0.5rem 0' }}>
                <div style={{ position: 'relative', width: '104px', height: '104px', flexShrink: 0 }}>
                  <svg width="104" height="104" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="48" fill="none" stroke="var(--bg-subtle)" strokeWidth="12" />
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="12"
                      strokeDasharray={`${(data.success_rate / 100) * 301.6} 301.6`}
                      strokeLinecap="round"
                      style={{
                        transform: 'rotate(-90deg)',
                        transformOrigin: '50% 50%',
                        transition: 'stroke-dasharray 0.5s ease',
                      }}
                    />
                  </svg>
                </div>

                <div>
                  <div className="tabular-num" style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.03em' }}>
                    {data.success_rate}%
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    {apps?.offer || 0} offers / {apps?.total || 0} total
                  </div>
                </div>
              </div>
            </div>

            {/* Interview Activity Stats */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Interview velocity</h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
                {[
                  { label: 'Total interviews', val: interviews?.total || 0 },
                  { label: 'Scheduled', val: interviews?.scheduled || 0 },
                  { label: 'Completed', val: interviews?.completed || 0 },
                  { label: 'Upcoming', val: interviews?.upcoming || 0 },
                ].map((stat) => (
                  <div key={stat.label} style={{ padding: '0.65rem 0.85rem', backgroundColor: 'var(--bg-subtle)', borderRadius: '6px' }}>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{stat.label}</div>
                    <div className="tabular-num" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>
                      {stat.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Application Status Distribution Breakdown */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Application status distribution</h3>
            </div>

            {apps && apps.total > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ height: '10px', width: '100%', display: 'flex', gap: '3px', borderRadius: '4px', overflow: 'hidden', backgroundColor: 'var(--bg-subtle)' }}>
                  {[
                    { label: 'Applied', count: apps.applied, color: '#a3a09a' },
                    { label: 'Interview', count: apps.interview, color: '#595753' },
                    { label: 'Offer', count: apps.offer, color: 'var(--accent)' },
                    { label: 'Rejected', count: apps.rejected, color: '#d8d4ce' },
                  ].map((item) =>
                    item.count > 0 ? (
                      <div key={item.label} title={`${item.label}: ${item.count}`} style={{ flexGrow: item.count, backgroundColor: item.color, borderRadius: '2px' }} />
                    ) : null
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1.1rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {[
                    { label: 'Applied', count: apps.applied, color: '#a3a09a' },
                    { label: 'Interview', count: apps.interview, color: '#595753' },
                    { label: 'Offer', count: apps.offer, color: 'var(--accent)' },
                    { label: 'Rejected', count: apps.rejected, color: '#d8d4ce' },
                  ].map((item) => (
                    <div key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: item.color }} />
                      <span>{item.label}</span>
                      <strong className="tabular-num" style={{ color: 'var(--text-main)' }}>{item.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No application data available yet.
              </p>
            )}
          </div>

          {/* Bottom 2-column charts */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {roleBreakdown.length > 0 && (
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Applications by job role</h3>
                </div>

                <div className="funnel-list">
                  {roleBreakdown.map((item) => {
                    const maxCount = roleBreakdown[0].count || 1;
                    const pct = Math.round((item.count / maxCount) * 100);
                    return (
                      <div key={item.role} className="funnel-row">
                        <div className="funnel-row-head">
                          <span className="funnel-row-label">{item.role}</span>
                          <span className="funnel-row-value tabular-num">{item.count}</span>
                        </div>
                        <div className="funnel-track">
                          <div className="funnel-fill" style={{ width: `${pct}%`, backgroundColor: 'var(--primary)' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {apps && apps.total > 0 && (
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Pipeline stage funnel</h3>
                </div>

                <div className="funnel-list">
                  {[
                    { label: 'Submitted applications', count: apps.total, pct: 100 },
                    { label: 'Reached interview or offer', count: apps.interview + apps.offer, pct: Math.round(((apps.interview + apps.offer) / apps.total) * 1000) / 10 },
                    { label: 'Offers received', count: apps.offer, pct: Math.round((apps.offer / apps.total) * 1000) / 10 },
                  ].map((stage) => (
                    <div key={stage.label} className="funnel-row">
                      <div className="funnel-row-head">
                        <span className="funnel-row-label">{stage.label}</span>
                        <span className="funnel-row-value tabular-num">{stage.count} · {stage.pct}%</span>
                      </div>
                      <div className="funnel-track">
                        <div className="funnel-fill" style={{ width: `${Math.max(stage.pct, stage.count > 0 ? 3 : 0)}%`, backgroundColor: 'var(--primary)' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
