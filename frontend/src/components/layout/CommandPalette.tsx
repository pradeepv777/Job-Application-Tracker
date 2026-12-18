import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  Briefcase,
  Building2,
  CalendarCheck,
  BarChart3,
  FileText,
  Moon,
  Sun,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { useTheme } from '../../context/ThemeContext';
import { applicationsApi } from '../../api/applications';
import { ApplicationRead } from '../../types/application';
import { Badge } from '../ui/Badge';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [apps, setApps] = useState<ApplicationRead[]>([]);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    applicationsApi
      .getApplications({ page: 1, limit: 30, sort_by: 'id', order: 'desc' })
      .then((res) => setApps(res.items))
      .catch(() => {});
  }, [isOpen]);

  const navActions = useMemo(
    () => [
      { label: 'Go to Overview', path: '/dashboard', icon: <LayoutDashboard size={15} /> },
      { label: 'Go to Applications', path: '/applications', icon: <Briefcase size={15} /> },
      { label: 'Go to Companies', path: '/companies', icon: <Building2 size={15} /> },
      { label: 'Go to Interviews', path: '/interviews', icon: <CalendarCheck size={15} /> },
      { label: 'Go to Analytics', path: '/analytics', icon: <BarChart3 size={15} /> },
      { label: 'Go to Resume', path: '/resume', icon: <FileText size={15} /> },
    ],
    []
  );

  const q = query.trim().toLowerCase();
  const filteredNav = navActions.filter((a) => !q || a.label.toLowerCase().includes(q));
  const filteredApps = apps
    .filter((app) => !q || app.company.toLowerCase().includes(q) || app.role.toLowerCase().includes(q))
    .slice(0, 6);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Quick Command" maxWidth="560px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '0.85rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-subtle)',
            }}
          />
          <input
            autoFocus
            type="text"
            className="form-input"
            placeholder="Type a page, company, or role..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: '2.35rem', height: '42px' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: '340px', overflowY: 'auto' }}>
          {filteredNav.map((item) => (
            <button
              key={item.path}
              type="button"
              className="nav-link"
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onClick={() => {
                navigate(item.path);
                onClose();
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}

          <button
            type="button"
            className="nav-link"
            style={{
              width: '100%',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => {
              toggleTheme();
              onClose();
            }}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} mode</span>
          </button>

          {filteredApps.length > 0 && (
            <div style={{ marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-subtle)', padding: '0 0.5rem 0.35rem' }}>
                Applications
              </div>
              {filteredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  className="nav-link"
                  style={{
                    width: '100%',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    justifyContent: 'space-between',
                  }}
                  onClick={() => {
                    navigate('/applications');
                    onClose();
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                    <Briefcase size={14} />
                    <span style={{ fontWeight: 600 }}>{app.company}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{app.role}</span>
                  </span>
                  <Badge status={app.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
