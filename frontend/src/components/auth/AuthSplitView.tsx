import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../api/client';

interface AuthSplitViewProps {
  defaultMode: 'login' | 'register';
}

export const AuthSplitView: React.FC<AuthSplitViewProps> = ({ defaultMode }) => {
  const isRegister = defaultMode === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login, register } = useAuth();
  const { showSuccess } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isRegister && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (isRegister && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!isRegister && !password) {
      setError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password });
        showSuccess('Account created', 'You can now sign in with your email and password.');
        navigate('/login');
      } else {
        await login(email.trim(), password, rememberMe);
        showSuccess('Welcome back', 'Signed in to JobLog.');
        navigate('/dashboard');
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (!isRegister && err.status === 401) {
          setError('Incorrect email or password. Please check your credentials and try again.');
        } else if (err.status === 429) {
          setError('Too many attempts. Please wait a minute and try again.');
        } else {
          setError(err.message);
        }
      } else {
        setError(
          isRegister
            ? 'Could not create your account. Please try again.'
            : 'Unable to sign in right now. Please try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="joblog-auth-shell">
      <section className="joblog-auth-hero">
        <div className="joblog-auth-hero-inner">
          <img
            src="/joblog-mark-light.svg"
            alt="JobLog"
            width={40}
            height={40}
            style={{ display: 'block', marginBottom: '1.35rem' }}
          />
          <div className="joblog-auth-eyebrow">JOB APPLICATION MANAGER</div>
          <h1 className="joblog-auth-headline">
            Make your<br />next move.
          </h1>
          <p className="joblog-auth-copy">
            Applications, interviews, and resumes.<br />
            One place to see what&apos;s next.
          </p>

          <div className="joblog-auth-steps" aria-hidden="true">
            <div className="joblog-auth-step">
              <span className="joblog-auth-step-line" style={{ width: '28px', background: '#4b4a46' }} />
              <span>01 / APPLIED</span>
            </div>
            <div className="joblog-auth-step">
              <span className="joblog-auth-step-line" style={{ width: '56px', background: '#81817b' }} />
              <span>02 / INTERVIEW</span>
            </div>
            <div className="joblog-auth-step">
              <span className="joblog-auth-step-line" style={{ width: '88px', background: '#f2f1ed' }} />
              <span>03 / OFFER</span>
            </div>
          </div>
        </div>
      </section>

      <section className="joblog-auth-form-col">
        <div className="joblog-auth-form-inner">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.4rem' }}>
            <img src="/joblog-mark.svg" alt="" width={24} height={24} style={{ display: 'block' }} />
            <span style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#171717' }}>
              JobLog
            </span>
          </div>

          <div className="joblog-auth-eyebrow" style={{ color: '#626262', marginBottom: '0.45rem' }}>
            {isRegister ? 'GET STARTED' : 'WELCOME BACK'}
          </div>
          <h2 style={{ fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.035em', color: '#171717', lineHeight: 1.1, marginBottom: '0.45rem' }}>
            {isRegister ? 'Create account' : 'Sign in'}
          </h2>
          <p style={{ fontSize: '0.9rem', color: '#595753', marginBottom: '1.65rem' }}>
            {isRegister
              ? 'Set up your workspace to track applications, interviews, and resumes.'
              : 'Pick up where you left off in your job search.'}
          </p>

          <form onSubmit={handleSubmit} className="joblog-auth-form" noValidate>
            {error && (
              <div className="auth-error-banner" role="alert">
                <AlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>{error}</span>
              </div>
            )}

            {isRegister && (
              <div className="joblog-field">
                <label htmlFor="auth-name">Name</label>
                <input
                  id="auth-name"
                  type="text"
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div className="joblog-field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="joblog-field">
              <label htmlFor="auth-password">Password</label>
              <div className="password-input-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {!isRegister && (
              <label className="joblog-remember">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
            )}

            <button type="submit" className="joblog-auth-submit" disabled={isSubmitting}>
              {isSubmitting
                ? (isRegister ? 'Creating account...' : 'Signing in...')
                : (isRegister ? 'Create account' : 'Sign in')}
            </button>
          </form>

          <p className="joblog-auth-switch">
            {isRegister ? (
              <>
                Already have an account? <Link to="/login">Sign in ↗</Link>
              </>
            ) : (
              <>
                New to JobLog? <Link to="/register">Create an account ↗</Link>
              </>
            )}
          </p>
        </div>
      </section>
    </div>
  );
};
