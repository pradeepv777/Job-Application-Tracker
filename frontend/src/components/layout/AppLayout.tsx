import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { CommandPalette } from './CommandPalette';

export const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [commandOpen, setCommandOpen] = useState<boolean>(false);
  const location = useLocation();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const getPageTitle = (path: string) => {
    if (path.startsWith('/applications')) return 'Applications';
    if (path.startsWith('/companies')) return 'Companies';
    if (path.startsWith('/interviews')) return 'Interviews';
    if (path.startsWith('/analytics')) return 'Analytics';
    if (path.startsWith('/resume')) return 'Resume';
    return 'Overview';
  };

  const title = getPageTitle(location.pathname);

  return (
    <div className="app-layout">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="app-main">
        <Topbar
          title={title}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onOpenCommand={() => setCommandOpen(true)}
        />
        <main className="page-container animate-fade-in">
          <Outlet />
        </main>
      </div>
      <CommandPalette isOpen={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  );
};
