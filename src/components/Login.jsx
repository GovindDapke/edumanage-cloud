import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Swal from '../utils/swal';

const DEMO_USERS = [
  { id: 'USR-SUPER', label: 'Super Admin', email: 'superadmin@edumanage.cloud' },
  { id: 'USR-ABC-ADM', label: 'ABC Public School Admin', email: 'admin@abcpublicschool.edu' },
  { id: 'USR-XYZ-ADM', label: 'XYZ Degree College Admin', email: 'registrar@xyzcollege.edu' },
  { id: 'USR-ABC-TCH1', label: 'Teacher 1 (With Registration)', email: 'rajesh.k@abcpublicschool.edu' },
  { id: 'USR-ABC-TCH2', label: 'Teacher 2 (No Registration)', email: 'sneha.j@abcpublicschool.edu' },
  { id: 'USR-ABC-STU1', label: 'Student Portal (Aarav)', email: 'aarav.sharma@abcpublicschool.edu' },
  { id: 'USR-ABC-PAR1', label: 'Parent Portal (2 Children)', email: 'ramesh.sharma@gmail.com' },
  { id: 'USR-SUN-ADM', label: 'Sunrise Academy (Deactivated Test)', email: 'principal@sunriseacademy.edu' },
];

export default function Login() {
  const { loginWithCredentials } = useApp();
  const [username, setUsername] = useState('superadmin@edumanage.cloud');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [inlineError, setInlineError] = useState(null);
  const [showPortalPicker, setShowPortalPicker] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setInlineError(null);

    const trimmedUser = username.trim();
    const trimmedPass = password.trim();
    if (!trimmedUser || !trimmedPass) {
      setInlineError('Email and password are required');
      Swal.toast('Authentication Fail', 'Please enter your email and password', 'error');
      return;
    }

    const res = loginWithCredentials(trimmedUser, trimmedPass);
    if (!res.ok) {
      setInlineError(res.message);
      Swal.toast('Authentication Fail', res.message, 'error');
      return;
    }

    Swal.toast('Authentication Success', `Welcome back, ${res.user.name}!`, 'success');
  };

  return (
    <div className="matching-login-page">
      <div className="matching-login-card">
        {/* Clean Brand Header matching TrueElements cyan soundwave */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 28 }}>
          <div className="brand-soundwave-icon">
            <span className="wave-bar bar-1" />
            <span className="wave-bar bar-2" />
            <span className="wave-bar bar-3" />
            <span className="wave-bar bar-4" />
          </div>
          <div className="brand-title-wrap">
            <span className="brand-name-main" style={{ fontSize: 20 }}>
              Edu<span className="brand-name-accent">Manage</span>
            </span>
            <span className="brand-sub-badge">School &amp; College Cloud</span>
          </div>
        </div>

        <form className="matching-login-form" onSubmit={handleSubmit}>
          {inlineError && (
            <div className="matching-inline-error">
              <span className="matching-inline-error-icon">✕</span>
              <span>{inlineError}</span>
            </div>
          )}

          <div className="matching-form-group">
            <label className="matching-form-label">
              <span className="matching-star">*</span> Email
            </label>
            <div className="matching-input-wrap">
              <span className="matching-input-icon-left">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0095e8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L1 7" />
                </svg>
              </span>
              <input
                type="text"
                className="matching-input"
                placeholder="Enter email or username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (inlineError) setInlineError(null);
                }}
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className="matching-form-group">
            <label className="matching-form-label">
              <span className="matching-star">*</span> Password
            </label>
            <div className="matching-input-wrap">
              <span className="matching-input-icon-left">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0095e8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                className="matching-input"
                placeholder="Enter password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (inlineError) setInlineError(null);
                }}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="matching-input-icon-right"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button type="submit" className="matching-signin-btn">
            Sign In
          </button>
        </form>

        <div style={{ marginTop: 18, textAlign: 'center' }}>
          <button
            type="button"
            onClick={() => setShowPortalPicker((p) => !p)}
            style={{
              background: 'none',
              border: 'none',
              color: '#0284c7',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {showPortalPicker ? 'Hide Portal Credentials ▲' : 'Select Demo Portal Account ▼'}
          </button>

          {showPortalPicker && (
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 5, textAlign: 'left' }}>
              {DEMO_USERS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setUsername(u.email);
                    setPassword('demo123');
                    setInlineError(null);
                  }}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    background: username === u.email ? '#f0f9ff' : '#f8fafc',
                    cursor: 'pointer',
                    fontSize: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: u.id === 'USR-SUN-ADM' ? '#dc2626' : '#1e293b',
                  }}
                >
                  <strong>{u.label}</strong>
                  <span style={{ color: '#64748b' }}>{u.email}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
