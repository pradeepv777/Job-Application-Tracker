import React from 'react';
import { FlipAuthCard } from '../components/auth/FlipAuthCard';
import '../components/auth/AuthPatternBg.css';

export const RegisterPage: React.FC = () => {
  return (
    <div className="uiverse-dark-pattern-bg">
      <div className="uiverse-grid-content">
        <div className="auth-split-shell">
          <div className="auth-desert-panel">
            <h1 className="auth-desert-title">
              Track your career<br />progress today.
            </h1>
            <p className="auth-desert-subtitle">
              Manage applications, schedule interviews, and monitor offers in one focused workspace.
            </p>
          </div>

          <div className="auth-split-left">
            <div
              style={{
                backgroundColor: '#ffffff',
                padding: '0.45rem 1.15rem',
                borderRadius: '5px',
                border: '2px solid #323232',
                boxShadow: '4px 4px 0px #323232',
              }}
            >
              <span
                style={{
                  fontSize: '1.35rem',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: '#1e3a8a',
                }}
              >
                Trackr
              </span>
            </div>

            <FlipAuthCard defaultMode="register" />
          </div>
        </div>
      </div>
    </div>
  );
};
