import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Swal from '../utils/swal';

const DEMO_USERS = [
  { id: 'USR-SUPER', label: 'Super Admin', email: 'superadmin@edumanage.cloud' },
  { id: 'USR-ABC-ADM', label: 'School Admin', email: 'admin@abcpublicschool.edu' },
  { id: 'USR-ABC-PRI', label: 'Principal', email: 'principal@abcpublicschool.edu' },
  { id: 'USR-ABC-ACC', label: 'Accountant', email: 'accountant@abcpublicschool.edu' },
  { id: 'USR-ABC-REC', label: 'Receptionist', email: 'reception@abcpublicschool.edu' },
  { id: 'USR-ABC-LIB', label: 'Librarian', email: 'librarian@abcpublicschool.edu' },
  { id: 'USR-ABC-LAB', label: 'Lab Assistant', email: 'lab@abcpublicschool.edu' },
  { id: 'USR-ABC-SPT', label: 'Sports Coach', email: 'coach@abcpublicschool.edu' },
  { id: 'USR-ABC-EXM', label: 'Examiner', email: 'examiner@abcpublicschool.edu' },
  { id: 'USR-XYZ-ADM', label: 'College Admin', email: 'registrar@xyzcollege.edu' },
  { id: 'USR-ABC-TCH1', label: 'Class Teacher', email: 'rajesh.k@abcpublicschool.edu' },
  { id: 'USR-ABC-DRV', label: 'Bus Driver', email: 'driver@abcpublicschool.edu' },
  { id: 'USR-ABC-STU1', label: 'Student Portal (Aarav)', email: 'aarav.sharma@abcpublicschool.edu' },
  { id: 'USR-ABC-PAR1', label: 'Parent Portal (2 Children)', email: 'ramesh.sharma@gmail.com' },
  { id: 'USR-SUN-ADM', label: 'Sunrise Academy (Blocked Test)', email: 'principal@sunriseacademy.edu' },
];

export default function Login() {
  const { loginWithCredentials, resetPasswordByEmail } = useApp();
  const [username, setUsername] = useState('superadmin@edumanage.cloud');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [inlineError, setInlineError] = useState(null);
  const [showPortalPicker, setShowPortalPicker] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetPass, setResetPass] = useState('');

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

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            <button
              type="button"
              onClick={() => {
                setResetEmail(username);
                setResetPass('');
                setForgotMode(true);
              }}
              style={{ background: 'none', border: 'none', color: '#0284c7', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
            >
              Forgot Password?
            </button>
          </div>

          <button type="submit" className="matching-signin-btn">
            Sign In
          </button>
        </form>

        {forgotMode && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = resetPasswordByEmail(resetEmail, resetPass);
              if (!res.ok) {
                Swal.toast('Reset Failed', res.message, 'error');
                return;
              }
              setUsername(resetEmail);
              setPassword(resetPass);
              setForgotMode(false);
              Swal.toast('Password Updated', `Password reset for ${res.user.name}.`, 'success');
            }}
            style={{ marginTop: 14, padding: 12, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>Reset Portal Password</div>
            <input className="matching-input" style={{ paddingLeft: 12 }} placeholder="Registered Email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} required />
            <input type="password" className="matching-input" style={{ paddingLeft: 12 }} placeholder="New Password (min 6 chars)" value={resetPass} onChange={(e) => setResetPass(e.target.value)} required />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="matching-signin-btn" style={{ flex: 1, height: 36, fontSize: 13 }}>Update Password</button>
              <button type="button" onClick={() => setForgotMode(false)} style={{ padding: '0 12px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontSize: 12.5 }}>Cancel</button>
            </div>
          </form>
        )}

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
