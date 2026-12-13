import React from 'react';
import { Layers, CalendarCheck, CheckCircle2, TrendingUp } from 'lucide-react';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

const sampleStages = [
  { company: 'Linear', role: 'Backend Engineer', stage: 'Offer', color: '#047857', bg: '#ecfdf5', border: '#a7f3d0' },
  { company: 'Vercel', role: 'Platform API', stage: 'Interview', color: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  { company: 'Notion', role: 'Product Engineer', stage: 'Applied', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
];

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  title,
  subtitle,
}) => {
  return (
    <div className="auth-viewport">
      <div className="auth-container">
        {/* Left Clean Architectural Preview Panel */}
        <div className="auth-hero-panel">
          <div className="auth-hero-brand">
            <span className="auth-brand-mark" aria-hidden="true">
              <Layers size={16} />
            </span>
            <span>Trackr</span>
          </div>

          <div className="auth-ledger-preview" aria-hidden="true">
            <div className="auth-ledger-header">
              <span>Pipeline ledger</span>
              <span className="auth-ledger-pill">
                <TrendingUp size={12} />
                Live sync
              </span>
            </div>

            <div className="auth-ledger-rows">
              {sampleStages.map((item) => (
                <div key={item.company} className="auth-ledger-row">
                  <div>
                    <div className="auth-ledger-company">{item.company}</div>
                    <div className="auth-ledger-role">{item.role}</div>
                  </div>
                  <span
                    className="auth-ledger-badge"
                    style={{
                      color: item.color,
                      backgroundColor: item.bg,
                      borderColor: item.border,
                    }}
                  >
                    {item.stage}
                  </span>
                </div>
              ))}
            </div>

            <div className="auth-ledger-footer">
              <div className="auth-ledger-stat">
                <CalendarCheck size={14} color="var(--accent)" />
                <span>Interview timeline</span>
              </div>
              <div className="auth-ledger-stat">
                <CheckCircle2 size={14} color="var(--accent)" />
                <span>Role analytics</span>
              </div>
            </div>
          </div>

          <div className="auth-hero-content">
            <h1 className="auth-hero-title">
              Every application, interview, and offer in one clear workspace.
            </h1>
            <p className="auth-hero-subtitle">
              Track your job search without spreadsheets, monitor conversion rates, and keep your resume ready.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="auth-form-panel">
          <div className="auth-form-header">
            <h2 className="auth-form-title">{title}</h2>
            <p className="auth-form-subtitle">{subtitle}</p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
};
