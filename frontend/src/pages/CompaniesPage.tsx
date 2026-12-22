import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { applicationsApi } from '../api/applications';
import { ApplicationRead } from '../types/application';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';
import { ApplicationDetailModal } from '../components/applications/ApplicationDetailModal';
import { useCurrency } from '../context/CurrencyContext';
import { Building2, Search } from 'lucide-react';

interface CompanyGroup {
  company: string;
  apps: ApplicationRead[];
  avgSalary: number;
  maxSalary: number;
}

export const CompaniesPage: React.FC = () => {
  const [applications, setApplications] = useState<ApplicationRead[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewingAppId, setViewingAppId] = useState<number | null>(null);
  const { formatCurrency: formatSalary } = useCurrency();

  const fetchCompanies = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const first = await applicationsApi.getApplications({ page: 1, limit: 100, sort_by: 'company', order: 'asc' });
      let allItems = [...first.items];
      if (first.total_pages > 1) {
        const rest = await Promise.all(
          Array.from({ length: first.total_pages - 1 }, (_, i) =>
            applicationsApi.getApplications({ page: i + 2, limit: 100, sort_by: 'company', order: 'asc' })
          )
        );
        for (const page of rest) allItems.push(...page.items);
      }
      setApplications(allItems);
    } catch (err: any) {
      setError(err.message || 'Failed to load companies.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const groups = useMemo<CompanyGroup[]>(() => {
    const map = new Map<string, ApplicationRead[]>();
    for (const app of applications) {
      const key = app.company.trim();
      const list = map.get(key) || [];
      list.push(app);
      map.set(key, list);
    }

    const q = search.trim().toLowerCase();
    return Array.from(map.entries())
      .filter(([company, apps]) => {
        if (!q) return true;
        return company.toLowerCase().includes(q) || apps.some((a) => a.role.toLowerCase().includes(q));
      })
      .map(([company, apps]) => {
        const totalSalary = apps.reduce((sum, a) => sum + a.salary, 0);
        const maxSalary = Math.max(...apps.map((a) => a.salary));
        return {
          company,
          apps,
          avgSalary: Math.round(totalSalary / apps.length),
          maxSalary,
        };
      });
  }, [applications, search]);

  if (isLoading) return <LoadingSpinner message="Loading companies..." />;

  if (error) {
    return (
      <div className="card" style={{ padding: '2.5rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--status-rejected-text)', fontWeight: 600, marginBottom: '1rem' }}>{error}</p>
        <button className="btn btn-primary btn-sm" onClick={fetchCompanies}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <div style={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.12em', color: 'var(--text-subtle)', marginBottom: '0.25rem' }}>
            COMPANY DIRECTORY
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.03em' }}>
            Companies
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            {groups.length} target {groups.length === 1 ? 'company' : 'companies'} across {applications.length} tracked applications.
          </p>
        </div>

        <div style={{ position: 'relative', minWidth: '240px' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }}
          />
          <input
            type="text"
            className="form-input"
            placeholder="Filter companies or roles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.25rem', height: '38px' }}
          />
        </div>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          icon={<Building2 size={26} />}
          title="No companies found"
          description="Add job applications to see companies grouped with salary benchmarks and roles."
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '1rem',
          }}
        >
          {groups.map((group) => (
            <div key={group.company} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                  <div className="company-avatar">{group.company.slice(0, 2).toUpperCase()}</div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: '0.98rem',
                        color: 'var(--text-main)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {group.company}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {group.apps.length} {group.apps.length === 1 ? 'application' : 'applications'}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-subtle)' }}>Avg salary</div>
                  <div className="tabular-num" style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {formatSalary(group.avgSalary)}
                  </div>
                </div>
              </div>

              <div className="ledger-list">
                {group.apps.map((app) => (
                  <div
                    key={app.id}
                    className="ledger-item"
                    style={{ cursor: 'pointer', padding: '0.55rem 0' }}
                    onClick={() => setViewingAppId(app.id)}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        {app.role}
                      </div>
                      <div className="tabular-num" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {formatSalary(app.salary)}
                      </div>
                    </div>
                    <Badge status={app.status} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <ApplicationDetailModal
        applicationId={viewingAppId}
        isOpen={viewingAppId !== null}
        onClose={() => setViewingAppId(null)}
      />
    </div>
  );
};
