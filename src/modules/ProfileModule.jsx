import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Link2,
  Mail,
  MapPin,
  Phone,
  Printer,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PERMISSION_MODULES } from '../data/rbacConfig';
import { showError, showSuccess } from '../utils/swal';

const ROLE_LABELS = {
  SUPER_ADMIN: 'Platform Super Admin',
  INSTITUTION_ADMIN: 'Institution Admin',
  TEACHER: 'Faculty',
  STUDENT: 'Student',
  PARENT: 'Parent',
};

function getPasswordStrength(pwd) {
  if (!pwd) return { label: '', pct: 0, color: '#e2e8f0' };
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 10) score += 1;
  if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
  if (score <= 1) return { label: 'Weak', pct: 30, color: '#ef4444' };
  if (score === 2) return { label: 'Fair', pct: 60, color: '#f59e0b' };
  if (score === 3) return { label: 'Good', pct: 80, color: '#0284c7' };
  return { label: 'Strong', pct: 100, color: '#10b981' };
}

export default function ProfileModule() {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    leaves,
    attendance,
    staffAttendance,
    payroll,
    teacherRatings,
    examMarks,
    getUserPermissions,
    updateOwnProfile,
    changeOwnPassword,
  } = useApp();
  const fileInputRef = useRef(null);

  const [subTab, setSubTab] = useState('info'); // 'info' | 'password' | 'permissions' | 'activity' | 'slips'
  const [selectedSlip, setSelectedSlip] = useState(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [infoForm, setInfoForm] = useState({
    name: '',
    email: '',
    phone: '',
    designation: '',
    department: '',
    location: '',
    bio: '',
  });

  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPwd, setShowPwd] = useState({ current: false, next: false, confirm: false });

  useEffect(() => {
    if (!currentUser) return;
    setInfoForm({
      name: currentUser.name || '',
      email: currentUser.email || '',
      phone: currentUser.phone || '',
      designation: currentUser.designation || ROLE_LABELS[currentUser.role] || currentUser.role || '',
      department: currentUser.department || '',
      location: currentUser.location || (activeInstitution ? `${activeInstitution.city}, ${activeInstitution.state}` : 'India Cloud HQ'),
      bio: currentUser.bio || '',
    });
    setImageUrlInput(
      currentUser.avatar_url && !currentUser.avatar_url.startsWith('data:') ? currentUser.avatar_url : ''
    );
  }, [currentUser, activeInstitution]);

  const userPerms = useMemo(() => (currentUser ? getUserPermissions(currentUser) : {}), [currentUser, getUserPermissions]);

  if (!currentUser) return null;

  const initials = (currentUser.name || 'EM')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const pwdStrength = getPasswordStrength(passForm.newPassword);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showError('Invalid File', 'Please select a valid PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showError('Image Too Large', 'Please choose a profile image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = updateOwnProfile({ avatar_url: reader.result });
      if (res.ok) showSuccess('Profile Photo Updated', 'Your profile photo is now live.');
      else showError('Upload Failed', res.message);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleApplyImageUrl = (e) => {
    e.preventDefault();
    const cleaned = imageUrlInput.trim();
    if (!cleaned) {
      showError('Missing URL', 'Paste a valid image URL (https://...) or upload a photo.');
      return;
    }
    if (!/^https?:\/\/.+/i.test(cleaned)) {
      showError('Invalid URL', 'Image URL must start with http:// or https://');
      return;
    }
    const res = updateOwnProfile({ avatar_url: cleaned });
    if (res.ok) showSuccess('Profile Image Updated', 'Profile photo URL saved.');
    else showError('Update Failed', res.message);
  };

  const handleRemovePhoto = () => {
    setImageUrlInput('');
    const res = updateOwnProfile({ avatar_url: '' });
    if (res.ok) showSuccess('Photo Removed', 'Reverted back to initials avatar.');
  };

  const handleSaveInfo = (e) => {
    e.preventDefault();
    if (!infoForm.name.trim()) {
      showError('Missing Name', 'Full Name is required.');
      return;
    }
    const res = updateOwnProfile({
      name: infoForm.name.trim(),
      email: infoForm.email.trim(),
      phone: infoForm.phone.trim(),
      designation: infoForm.designation.trim(),
      department: infoForm.department.trim(),
      location: infoForm.location.trim(),
      bio: infoForm.bio.trim(),
    });
    if (!res.ok) {
      showError('Update Failed', res.message);
      return;
    }
    showSuccess('Profile Saved', 'Your account information has been updated.');
  };

  const handleUpdatePassword = (e) => {
    e.preventDefault();
    if (!passForm.currentPassword || !passForm.newPassword || !passForm.confirmPassword) {
      showError('Required Fields', 'Please fill in all password fields.');
      return;
    }
    if (passForm.newPassword !== passForm.confirmPassword) {
      showError('Mismatch', 'New password and confirm password do not match.');
      return;
    }
    if (passForm.newPassword === passForm.currentPassword) {
      showError('Unchanged Password', 'New password must differ from current password.');
      return;
    }
    const res = changeOwnPassword(passForm.currentPassword, passForm.newPassword);
    if (!res.ok) {
      showError('Password Update Failed', res.message);
      return;
    }
    setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    showSuccess('Password Changed', 'Your new password is active for future sign-ins.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Hero Profile Cover Card */}
      <div className="erp-card profile-hero-card">
        <div className="profile-hero-banner">
          <div className="profile-hero-banner-badges">
            <span className="profile-hero-pill">
              <Building2 size={13} /> {activeInstitution?.name || 'EduManage Cloud HQ'}
            </span>
            <span className="profile-hero-pill is-green">
              <CheckCircle2 size={13} /> {currentUser.status_code || 'ACTIVE'}
            </span>
          </div>
        </div>

        <div className="profile-hero-body">
          <div className="profile-hero-identity">
            <div className="profile-avatar-xl-wrap">
              {currentUser.avatar_url ? (
                <img src={currentUser.avatar_url} alt={currentUser.name} className="profile-avatar-xl-img" />
              ) : (
                <div className="profile-avatar-xl-fallback">{initials}</div>
              )}
              <button
                type="button"
                className="profile-avatar-camera-btn"
                onClick={() => fileInputRef.current?.click()}
                title="Upload Profile Photo"
              >
                <Camera size={14} />
              </button>
            </div>

            <div style={{ minWidth: 0, flex: 1, paddingBottom: 2 }}>
              <h1 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 800, color: '#0f172a' }}>
                {currentUser.name}
              </h1>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 14px', fontSize: 12.5, color: '#475569' }}>
                <span style={{ color: '#0284c7', fontWeight: 700 }}>
                  {currentUser.designation || ROLE_LABELS[currentUser.role] || currentUser.role}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Mail size={13} color="#64748b" /> {currentUser.email}
                </span>
                {currentUser.phone && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Phone size={13} color="#64748b" /> {currentUser.phone}
                  </span>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={13} color="#64748b" /> {infoForm.location}
                </span>
              </div>
            </div>
          </div>

          <div className="profile-hero-tabs">
            <button
              type="button"
              className={`erp-btn ${subTab === 'info' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              onClick={() => setSubTab('info')}
            >
              <User size={15} /> Personal Info
            </button>
            <button
              type="button"
              className={`erp-btn ${subTab === 'password' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              onClick={() => setSubTab('password')}
            >
              <KeyRound size={15} /> Password &amp; Security
            </button>
            <button
              type="button"
              className={`erp-btn ${subTab === 'permissions' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              onClick={() => setSubTab('permissions')}
            >
              <ShieldCheck size={15} /> My Access
            </button>
            <button
              type="button"
              className={`erp-btn ${subTab === 'activity' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              onClick={() => setSubTab('activity')}
            >
              <FileText size={15} /> Attendance, Leaves &amp; Ratings
            </button>
            {!['STUDENT', 'PARENT'].includes(currentUser.role) && (
              <button
                type="button"
                className={`erp-btn ${subTab === 'slips' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
                onClick={() => setSubTab('slips')}
              >
                <Briefcase size={15} /> My Salary Slips
              </button>
            )}
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={handlePhotoUpload}
      />

      <div className="profile-page-grid">
        {/* Left Card: Photo Controls + Account Metadata */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
              Profile Photo
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 12, color: '#64748b' }}>
              Upload PNG/JPG/WEBP (up to 2 MB) or paste an image URL.
            </p>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera size={14} /> {currentUser.avatar_url ? 'Change Photo' : 'Upload Photo'}
              </button>
              {currentUser.avatar_url && (
                <button
                  type="button"
                  className="erp-btn erp-btn-danger"
                  onClick={handleRemovePhoto}
                  title="Remove Photo"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            <form onSubmit={handleApplyImageUrl} style={{ marginTop: 14 }}>
              <div className="erp-form-group" style={{ marginBottom: 8 }}>
                <label className="erp-form-label">Or Paste Image URL</label>
                <input
                  type="url"
                  className="erp-form-input"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                />
              </div>
              <button
                type="submit"
                className="erp-btn erp-btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Link2 size={14} /> Apply Image URL
              </button>
            </form>
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
              Account Details
            </h3>
            <div className="profile-meta-list">
              <div className="profile-meta-row">
                <span>Account ID</span>
                <strong>{currentUser.id}</strong>
              </div>
              <div className="profile-meta-row">
                <span>Role Code</span>
                <strong>{currentUser.role}</strong>
              </div>
              <div className="profile-meta-row">
                <span>Workspace</span>
                <strong>{activeInstitution?.code || 'GLOBAL HQ'}</strong>
              </div>
              <div className="profile-meta-row">
                <span>Password</span>
                <strong>{currentUser.password ? 'Custom Set' : 'Demo Default'}</strong>
              </div>
            </div>

            {activeInstitution?.social_links && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>Official School Channels</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {Object.entries(activeInstitution.social_links).map(([key, url]) => (
                    <a
                      key={key}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="erp-status-pill pill-blue"
                      style={{ textDecoration: 'none', textTransform: 'capitalize' }}
                    >
                      {key}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Card: Active Profile Section */}
        <div className="erp-card" style={{ padding: 24 }}>
          {subTab === 'info' && (
            <form onSubmit={handleSaveInfo}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                Personal &amp; Contact Information
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: 12.5, color: '#64748b' }}>
                Update your profile details, contact information, and campus bio.
              </p>

              <div className="profile-two-col-grid">
                <div className="erp-form-group">
                  <label className="erp-form-label">Full Name *</label>
                  <input
                    className="erp-form-input"
                    required
                    value={infoForm.name}
                    onChange={(e) => setInfoForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label">Email Address *</label>
                  <input
                    type="email"
                    className="erp-form-input"
                    required
                    value={infoForm.email}
                    onChange={(e) => setInfoForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="name@school.edu"
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label">Phone Number</label>
                  <input
                    className="erp-form-input"
                    value={infoForm.phone}
                    onChange={(e) => setInfoForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 98XXXXXXXX"
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label">Designation</label>
                  <input
                    className="erp-form-input"
                    value={infoForm.designation}
                    onChange={(e) => setInfoForm((p) => ({ ...p, designation: e.target.value }))}
                    placeholder="e.g. Senior Faculty"
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label">Department</label>
                  <input
                    className="erp-form-input"
                    value={infoForm.department}
                    onChange={(e) => setInfoForm((p) => ({ ...p, department: e.target.value }))}
                    placeholder="e.g. Administration"
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-form-label">Campus Location</label>
                  <input
                    className="erp-form-input"
                    value={infoForm.location}
                    onChange={(e) => setInfoForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder="Pune, Maharashtra"
                  />
                </div>
              </div>

              <div className="erp-form-group" style={{ marginTop: 10 }}>
                <label className="erp-form-label">About</label>
                <textarea
                  className="erp-form-textarea"
                  rows={3}
                  value={infoForm.bio}
                  onChange={(e) => setInfoForm((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Optional bio, office hours, or emergency contact notes..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <Save size={15} /> Save Profile Changes
                </button>
              </div>
            </form>
          )}

          {subTab === 'password' && (
            <form onSubmit={handleUpdatePassword}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                Change Account Password
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: 12.5, color: '#64748b' }}>
                {!currentUser.password
                  ? 'Default demo password is "admin123". Enter it below to set your custom password.'
                  : 'Verify your current password and enter a strong new password (minimum 6 characters).'}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 480 }}>
                <div className="erp-form-group">
                  <label className="erp-form-label">Current Password *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPwd.current ? 'text' : 'password'}
                      className="erp-form-input"
                      style={{ paddingRight: 38 }}
                      required
                      value={passForm.currentPassword}
                      onChange={(e) => setPassForm((p) => ({ ...p, currentPassword: e.target.value }))}
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      className="profile-pwd-eye-btn"
                      onClick={() => setShowPwd((p) => ({ ...p, current: !p.current }))}
                    >
                      {showPwd.current ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div className="erp-form-group">
                  <label className="erp-form-label">New Password *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPwd.next ? 'text' : 'password'}
                      className="erp-form-input"
                      style={{ paddingRight: 38 }}
                      required
                      minLength={6}
                      value={passForm.newPassword}
                      onChange={(e) => setPassForm((p) => ({ ...p, newPassword: e.target.value }))}
                      placeholder="Minimum 6 characters"
                    />
                    <button
                      type="button"
                      className="profile-pwd-eye-btn"
                      onClick={() => setShowPwd((p) => ({ ...p, next: !p.next }))}
                    >
                      {showPwd.next ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {passForm.newPassword && (
                    <div style={{ marginTop: 6 }}>
                      <div style={{ height: 5, borderRadius: 99, background: '#f1f5f9', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${pwdStrength.pct}%`,
                            height: '100%',
                            background: pwdStrength.color,
                            transition: 'width 0.2s ease',
                          }}
                        />
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: pwdStrength.color, marginTop: 3 }}>
                        Strength: {pwdStrength.label}
                      </div>
                    </div>
                  )}
                </div>

                <div className="erp-form-group">
                  <label className="erp-form-label">Confirm New Password *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPwd.confirm ? 'text' : 'password'}
                      className="erp-form-input"
                      style={{ paddingRight: 38 }}
                      required
                      minLength={6}
                      value={passForm.confirmPassword}
                      onChange={(e) => setPassForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      placeholder="Re-enter new password"
                    />
                    <button
                      type="button"
                      className="profile-pwd-eye-btn"
                      onClick={() => setShowPwd((p) => ({ ...p, confirm: !p.confirm }))}
                    >
                      {showPwd.confirm ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {passForm.confirmPassword && passForm.newPassword !== passForm.confirmPassword && (
                    <div style={{ fontSize: 11.5, color: '#ef4444', marginTop: 4 }}>
                      Passwords do not match
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-start', gap: 10, marginTop: 20 }}>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <KeyRound size={15} /> Update Password
                </button>
              </div>
            </form>
          )}

          {subTab === 'activity' && (
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                My Attendance, Leaves, Performance &amp; Documents
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#64748b' }}>
                Live personal overview synced across Attendance, Leave Approvals, and Anonymous Feedback.
              </p>

              {(() => {
                const isStu = currentUser.role === 'STUDENT';
                const targetId = isStu ? currentUser.student_id : currentUser.id;
                const myLeaves = (leaves || []).filter((l) => l.tenant_id === activeTenantId && l.applicant_id === targetId);
                const myAtt = isStu
                  ? (attendance || []).filter((a) => a.tenant_id === activeTenantId && a.student_id === targetId)
                  : (staffAttendance || []).filter((a) => a.tenant_id === activeTenantId && a.user_id === targetId);
                const presentCnt = myAtt.filter((a) => (a.status_code || a.status) === 'PRESENT').length;
                const attPct = myAtt.length > 0 ? Math.round((presentCnt / myAtt.length) * 100) : 100;
                const myRatings = (teacherRatings || []).filter((r) => r.tenant_id === activeTenantId && r.teacher_id === currentUser.id);
                const avgRating = myRatings.length > 0 ? (myRatings.reduce((a, r) => a + Number(r.stars || 0), 0) / myRatings.length).toFixed(1) : null;
                const myMarks = isStu ? (examMarks || []).filter((m) => m.tenant_id === activeTenantId && m.student_id === targetId) : [];
                const obt = myMarks.reduce((a, m) => a + Number(m.marks_obtained || 0), 0);
                const mx = myMarks.reduce((a, m) => a + Number(m.max_marks || 0), 0);
                const perfPct = mx > 0 ? ((obt / mx) * 100).toFixed(1) : null;

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="modern-kpi-grid">
                      <div className="modern-kpi-card">
                        <div className="kpi-title-text">Attendance Rate</div>
                        <div className="kpi-value-text" style={{ color: '#059669' }}>{attPct}%</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{presentCnt} / {myAtt.length || 1} day(s) present</div>
                      </div>
                      <div className="modern-kpi-card">
                        <div className="kpi-title-text">Total Leaves Applied</div>
                        <div className="kpi-value-text">{myLeaves.length}</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{myLeaves.filter((l) => l.status_code === 'APPROVED').length} approved</div>
                      </div>
                      <div className="modern-kpi-card">
                        <div className="kpi-title-text">{isStu ? 'Exam Aggregate' : 'Anonymous Rating'}</div>
                        <div className="kpi-value-text" style={{ color: '#0284c7' }}>
                          {isStu ? (perfPct ? `${perfPct}%` : 'N/A') : (avgRating ? `${avgRating} ★` : 'N/A')}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>
                          {isStu ? `${myMarks.length} evaluated paper(s)` : `${myRatings.length} student/parent feedback (identity protected)`}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>Leave History</div>
                    <div className="erp-table-wrap">
                      <table className="erp-table">
                        <thead><tr><th>Dates</th><th>Reason</th><th>Status</th><th>Decision Remark</th></tr></thead>
                        <tbody>
                          {myLeaves.length === 0 ? (
                            <tr><td colSpan={4} className="erp-empty-cell">No personal leave requests recorded.</td></tr>
                          ) : (
                            myLeaves.map((lv) => (
                              <tr key={lv.id}>
                                <td>{lv.from_date} → {lv.to_date}</td>
                                <td>{lv.reason}</td>
                                <td><span className="erp-status-pill pill-blue">{lv.status_code}</span></td>
                                <td>{lv.decision_remark || '-'}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {subTab === 'slips' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                    My Salary Slips History
                  </h3>
                  <div style={{ fontSize: 12.5, color: '#64748b' }}>
                    Automatically published here upon Principal/Admin monthly payroll approval.
                  </div>
                </div>
                {selectedSlip && (
                  <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => window.print()}>
                    <Printer size={14} /> Print Selected Slip
                  </button>
                )}
              </div>

              {selectedSlip ? (
                <div className="receipt-sheet" style={{ marginBottom: 14 }}>
                  <div className="receipt-header">
                    <div>
                      <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{activeInstitution?.name}</h2>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Employee Payslip • Month {selectedSlip.month}</div>
                    </div>
                    <button type="button" className="erp-btn-secondary erp-btn-sm no-print" onClick={() => setSelectedSlip(null)}>Close Preview</button>
                  </div>
                  <div className="receipt-meta-grid">
                    <div><strong>Employee:</strong> {currentUser.name}</div>
                    <div><strong>Pay Month:</strong> {selectedSlip.month}</div>
                    <div><strong>Working Days:</strong> {selectedSlip.working_days || 26} ({selectedSlip.present_days || 25} Present)</div>
                    <div><strong>Basic + HRA:</strong> ₹{((selectedSlip.basic_salary || 0) + (selectedSlip.hra || 0)).toLocaleString('en-IN')}</div>
                    <div><strong>Allowances:</strong> ₹{(selectedSlip.allowances || 0).toLocaleString('en-IN')}</div>
                    <div><strong>Deductions:</strong> ₹{(selectedSlip.deductions || 0).toLocaleString('en-IN')}</div>
                    <div><strong>Net Payable:</strong> <strong style={{ color: '#059669' }}>₹{(selectedSlip.net_salary || 0).toLocaleString('en-IN')}</strong></div>
                    <div><strong>Payment Status:</strong> {selectedSlip.status}</div>
                  </div>
                </div>
              ) : null}

              {(() => {
                const mySlips = (payroll || []).filter((p) => p.tenant_id === activeTenantId && p.user_id === currentUser.id);
                return (
                  <div className="erp-table-wrap">
                    <table className="erp-table">
                      <thead><tr><th>Month</th><th>Working Days</th><th>Basic</th><th>Deductions</th><th>Net Pay</th><th>Status</th><th style={{ textAlign: 'right' }}>Slip</th></tr></thead>
                      <tbody>
                        {mySlips.length === 0 ? (
                          <tr><td colSpan={7} className="erp-empty-cell">No monthly salary slips generated yet for this account.</td></tr>
                        ) : (
                          mySlips.map((slp) => (
                            <tr key={slp.id}>
                              <td><strong>{slp.month}</strong></td>
                              <td>{slp.present_days || 25} / {slp.working_days || 26}</td>
                              <td>₹{Number(slp.basic_salary || 0).toLocaleString('en-IN')}</td>
                              <td>₹{Number(slp.deductions || 0).toLocaleString('en-IN')}</td>
                              <td><strong style={{ color: '#059669' }}>₹{Number(slp.net_salary || 0).toLocaleString('en-IN')}</strong></td>
                              <td><span className="erp-status-pill pill-green">{slp.status}</span></td>
                              <td style={{ textAlign: 'right' }}>
                                <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setSelectedSlip(slp)}>
                                  <Printer size={13} /> View PDF Slip
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          )}

          {subTab === 'permissions' && (
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                My Role &amp; Module Permissions
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#64748b' }}>
                {currentUser.role === 'SUPER_ADMIN'
                  ? 'Platform Super Admin has full access across all SaaS tenants and modules.'
                  : 'Permissions assigned to your role and account overrides:'}
              </p>

              <div className="erp-table-wrap">
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Module</th>
                      <th>View</th>
                      <th>Create</th>
                      <th>Edit</th>
                      <th>Delete</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PERMISSION_MODULES.map((m) => {
                      const p =
                        currentUser.role === 'SUPER_ADMIN'
                          ? { view: true, create: true, edit: true, delete: true }
                          : userPerms?.[m.key] || {};
                      return (
                        <tr key={m.key}>
                          <td style={{ fontWeight: 600 }}>{m.label}</td>
                          <td>{p.view ? <span className="erp-badge badge-green">Yes</span> : <span className="erp-badge badge-slate">No</span>}</td>
                          <td>{p.create ? <span className="erp-badge badge-blue">Yes</span> : <span className="erp-badge badge-slate">No</span>}</td>
                          <td>{p.edit ? <span className="erp-badge badge-blue">Yes</span> : <span className="erp-badge badge-slate">No</span>}</td>
                          <td>{p.delete ? <span className="erp-badge badge-amber">Yes</span> : <span className="erp-badge badge-slate">No</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
