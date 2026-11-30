import React, { useEffect, useRef, useState } from 'react';
import { Camera, Eye, EyeOff, KeyRound, Mail, Phone, Save, ShieldCheck, Trash2, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { showError, showSuccess } from '../utils/swal';

const ROLE_LABELS = {
  SUPER_ADMIN: 'Platform Super Admin',
  INSTITUTION_ADMIN: 'Institution Admin',
  TEACHER: 'Faculty / Teacher',
  STUDENT: 'Student',
  PARENT: 'Parent / Guardian',
};

export default function ProfileModule() {
  const { currentUser, activeInstitution, updateOwnProfile, changeOwnPassword } = useApp();
  const fileInputRef = useRef(null);

  const [subTab, setSubTab] = useState('info'); // 'info' | 'password'
  const [infoForm, setInfoForm] = useState({
    name: '',
    email: '',
    phone: '',
    designation: '',
    department: '',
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
      bio: currentUser.bio || '',
    });
  }, [currentUser]);

  if (!currentUser) return null;

  const initials = (currentUser.name || 'EM')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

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
      if (res.ok) showSuccess('Profile Photo Updated', 'Your avatar has been saved.');
      else showError('Upload Failed', res.message);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    const res = updateOwnProfile({ avatar_url: '' });
    if (res.ok) showSuccess('Profile Photo Removed', 'Reverted to default initials avatar.');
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
      bio: infoForm.bio.trim(),
    });
    if (!res.ok) {
      showError('Update Failed', res.message);
      return;
    }
    showSuccess('Profile Updated', 'Your personal details have been saved.');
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
    showSuccess('Password Changed', 'Use your new password the next time you sign in.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">My Profile &amp; Account Security</h1>
          <p className="erp-page-subtitle">
            Manage your profile photo, contact details, and login password
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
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
            <KeyRound size={15} /> Change Password
          </button>
        </div>
      </div>

      <div className="profile-page-grid">
        {/* Left Avatar & Identity Card */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: 24 }}>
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
              <Camera size={15} />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            style={{ display: 'none' }}
            onChange={handlePhotoUpload}
          />

          <h2 style={{ margin: '14px 0 4px', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
            {currentUser.name}
          </h2>
          <div style={{ fontSize: 12.5, color: '#0284c7', fontWeight: 600 }}>
            {currentUser.designation || ROLE_LABELS[currentUser.role] || currentUser.role}
          </div>
          <span className="erp-badge badge-green" style={{ marginTop: 10 }}>
            <ShieldCheck size={12} /> {currentUser.status_code || 'ACTIVE'}
          </span>

          <div style={{ display: 'flex', gap: 8, marginTop: 16, width: '100%' }}>
            <button
              type="button"
              className="erp-btn erp-btn-secondary"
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

          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 8 }}>
            Supports PNG, JPG, WEBP up to 2 MB
          </div>

          <div
            style={{
              width: '100%',
              borderTop: '1px solid #f1f5f9',
              marginTop: 18,
              paddingTop: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              textAlign: 'left',
              fontSize: 12.5,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569' }}>
              <Mail size={14} color="#02a9e8" />
              <span style={{ wordBreak: 'break-all' }}>{currentUser.email}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569' }}>
              <Phone size={14} color="#02a9e8" />
              <span>{currentUser.phone || 'Not provided'}</span>
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b', background: '#f8fafc', padding: '8px 10px', borderRadius: 8 }}>
              <strong>Workspace:</strong> {activeInstitution?.name || 'Platform Super Admin HQ'}
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="erp-card" style={{ padding: 24 }}>
          {subTab === 'info' ? (
            <form onSubmit={handleSaveInfo}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                Personal &amp; Contact Information
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: 12.5, color: '#64748b' }}>
                Updates reflect across the header, sidebar, and user directory immediately.
              </p>

              <div className="erp-form-grid">
                <div className="erp-field">
                  <label>Full Name *</label>
                  <input
                    className="erp-input"
                    required
                    value={infoForm.name}
                    onChange={(e) => setInfoForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="erp-field">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    className="erp-input"
                    required
                    value={infoForm.email}
                    onChange={(e) => setInfoForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="name@school.edu"
                  />
                </div>
                <div className="erp-field">
                  <label>Phone / WhatsApp Number</label>
                  <input
                    className="erp-input"
                    value={infoForm.phone}
                    onChange={(e) => setInfoForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 98XXXXXXXX"
                  />
                </div>
                <div className="erp-field">
                  <label>Designation / Title</label>
                  <input
                    className="erp-input"
                    value={infoForm.designation}
                    onChange={(e) => setInfoForm((p) => ({ ...p, designation: e.target.value }))}
                    placeholder="e.g. Principal / Senior Faculty"
                  />
                </div>
                <div className="erp-field">
                  <label>Department</label>
                  <input
                    className="erp-input"
                    value={infoForm.department}
                    onChange={(e) => setInfoForm((p) => ({ ...p, department: e.target.value }))}
                    placeholder="e.g. Administration / Science"
                  />
                </div>
                <div className="erp-field">
                  <label>Account Role</label>
                  <input
                    className="erp-input"
                    disabled
                    value={ROLE_LABELS[currentUser.role] || currentUser.role}
                  />
                </div>
              </div>

              <div className="erp-field" style={{ marginTop: 14 }}>
                <label>Short Bio / Notes</label>
                <textarea
                  className="erp-input"
                  rows={3}
                  value={infoForm.bio}
                  onChange={(e) => setInfoForm((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Optional bio, office hours, or emergency contact notes..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <Save size={15} /> Save Profile Changes
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleUpdatePassword}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                Change Account Password
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: 12.5, color: '#64748b' }}>
                {!currentUser.password
                  ? 'Default demo password is "admin123". Set a custom password below (min 6 characters).'
                  : 'Enter your current password to set a new sign-in password.'}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 460 }}>
                <div className="erp-field">
                  <label>Current Password *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPwd.current ? 'text' : 'password'}
                      className="erp-input"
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

                <div className="erp-field">
                  <label>New Password *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPwd.next ? 'text' : 'password'}
                      className="erp-input"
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
                </div>

                <div className="erp-field">
                  <label>Confirm New Password *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPwd.confirm ? 'text' : 'password'}
                      className="erp-input"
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
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-start', gap: 10, marginTop: 22 }}>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <KeyRound size={15} /> Update Password
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
