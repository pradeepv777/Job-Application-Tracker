import React from 'react';
import { Menu, LogOut, Moon, Sun, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

interface TopbarProps {
  title: string;
  onToggleSidebar: () => void;
  onOpenCommand?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ title, onToggleSidebar, onOpenCommand }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="app-topbar">
      <div className="topbar-left">
        <button
          className="btn-icon btn-ghost mobile-menu-toggle"
          onClick={onToggleSidebar}
          aria-label="Toggle Navigation Menu"
        >
          <Menu size={20} />
        </button>
        <h1 className="topbar-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.9rem', fontWeight: 600 }}>
          <span style={{ color: 'var(--text-subtle)', fontWeight: 500 }}>Workspace</span>
          <span style={{ color: 'var(--text-subtle)', fontWeight: 400 }}>/</span>
          <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>{title}</span>
        </h1>
      </div>

      <div className="topbar-right">
        {onOpenCommand && (
          <button
            type="button"
            onClick={onOpenCommand}
            className="btn btn-secondary btn-sm"
            style={{ height: '34px', fontSize: '0.78rem', gap: '0.45rem' }}
            title="Quick command (Ctrl+K)"
          >
            <Search size={13} />
            <span>Quick jump</span>
            <kbd
              style={{
                fontSize: '0.68rem',
                padding: '1px 5px',
                borderRadius: '4px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-subtle)',
              }}
            >
              Ctrl+K
            </kbd>
          </button>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          className="btn-icon btn-secondary"
          style={{ width: '34px', height: '34px' }}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button
          onClick={logout}
          className="btn btn-secondary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          title={`Signed in as ${user?.email}`}
        >
          <LogOut size={14} />
          <span>Sign out</span>
        </button>
      </div>
    </header>
  );
};
