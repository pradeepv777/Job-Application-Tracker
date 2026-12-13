import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const location = useLocation();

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
        <Topbar title={title} onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="page-container animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
