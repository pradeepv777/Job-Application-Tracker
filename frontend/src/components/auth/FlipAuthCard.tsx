/*
From Uiverse.io by andrew-demchenk0 - https://uiverse.io/andrew-demchenk0/afraid-cougar-9
MIT License, Copyright (c) andrew-demchenk0 (A)
*/

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import './FlipAuthCard.css';

interface FlipAuthCardProps {
  defaultMode?: 'login' | 'register';
}

export const FlipAuthCard: React.FC<FlipAuthCardProps> = ({ defaultMode = 'login' }) => {
  const [isSignUp, setIsSignUp] = useState(defaultMode === 'register');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Sign up state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  const { login, register } = useAuth();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!loginEmail.trim() || !/\S+@\S+\.\S+/.test(loginEmail)) {
      setLoginError('Enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setLoginError('Password is required.');
      return;
    }

    setIsLoggingIn(true);
    try {
      await login(loginEmail.trim(), loginPassword, true);
      showSuccess('Welcome back', 'Signed in to Trackr.');
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.message || 'Invalid email or password.';
      setLoginError(msg);
      showError('Sign in failed', msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regName.trim()) {
      setRegError('Name is required.');
      return;
    }
    if (!regEmail.trim() || !/\S+@\S+\.\S+/.test(regEmail)) {
      setRegError('Enter a valid email address.');
      return;
    }
    if (regPassword.length < 8) {
      setRegError('Password must be at least 8 characters.');
      return;
    }

    setIsRegistering(true);
    try {
      await register({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
      });
      showSuccess('Account created', 'You can now log in with your credentials.');
      setLoginEmail(regEmail.trim());
      setLoginPassword('');
      setIsSignUp(false);
    } catch (err: any) {
      const msg = err.message?.includes('Registration failed')
        ? 'This email is already registered.'
        : err.message || 'Could not create account.';
      setRegError(msg);
      showError('Sign up failed', msg);
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="uiverse-wrapper">
      <div className="uiverse-card-switch">
        <div className="uiverse-switch">
          <input
            id="uiverse-auth-toggle"
            type="checkbox"
            className="uiverse-toggle"
            checked={isSignUp}
            onChange={(e) => setIsSignUp(e.target.checked)}
            aria-label="Toggle between Log in and Sign up"
          />
          <label htmlFor="uiverse-auth-toggle" className="uiverse-slider" />
          <span className="uiverse-card-side" aria-hidden="true" />

          <div className="uiverse-flip-card__inner">
            <div className="uiverse-flip-card__front">
              <div className="uiverse-title">Log in</div>
              <form className="uiverse-flip-card__form" onSubmit={handleLogin}>
                <input
                  className="uiverse-flip-card__input"
                  name="email"
                  placeholder="Email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
                <input
                  className="uiverse-flip-card__input"
                  name="password"
                  placeholder="Password"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                {loginError && <div className="uiverse-form-error">{loginError}</div>}
                <button className="uiverse-flip-card__btn" type="submit" disabled={isLoggingIn}>
                  {isLoggingIn ? 'Wait...' : "Let's go!"}
                </button>
              </form>
            </div>

            <div className="uiverse-flip-card__back">
              <div className="uiverse-title">Sign up</div>
              <form className="uiverse-flip-card__form" onSubmit={handleSignUp}>
                <input
                  className="uiverse-flip-card__input"
                  name="name"
                  placeholder="Name"
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  autoComplete="name"
                  required
                />
                <input
                  className="uiverse-flip-card__input"
                  name="email"
                  placeholder="Email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
                <input
                  className="uiverse-flip-card__input"
                  name="password"
                  placeholder="Password"
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                {regError && <div className="uiverse-form-error">{regError}</div>}
                <button className="uiverse-flip-card__btn" type="submit" disabled={isRegistering}>
                  {isRegistering ? 'Wait...' : 'Confirm!'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
