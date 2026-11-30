import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import AppLayout from './components/AppLayout';
import Login from './components/Login';
import AcademicMastersModule from './modules/AcademicMastersModule';
import AttendanceModule from './modules/AttendanceModule';
import CommunicationModule from './modules/CommunicationModule';
import DashboardModule from './modules/DashboardModule';
import ExamsModule from './modules/ExamsModule';
import FeesModule from './modules/FeesModule';
import LeavesModule from './modules/LeavesModule';
import LibraryModule from './modules/LibraryModule';
import MasterStatusesModule from './modules/MasterStatusesModule';
import ProfileModule from './modules/ProfileModule';
import ReportsModule from './modules/ReportsModule';
import RolesModule from './modules/RolesModule';
import SportsModule from './modules/SportsModule';
import StudentsModule from './modules/StudentsModule';
import SuperAdminModule from './modules/SuperAdminModule';
import TimetableModule from './modules/TimetableModule';
import TransportModule from './modules/TransportModule';
import UsersModule from './modules/UsersModule';

function PortalRouter() {
  const { currentUser, isTenantBlocked, hasPermission, logout } = useApp();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedChildId, setSelectedChildId] = useState('');

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role === 'SUPER_ADMIN') {
      setActiveTab('super_dashboard');
    } else {
      setActiveTab('dashboard');
    }
    if (currentUser.role === 'PARENT' && currentUser.child_ids?.length) {
      setSelectedChildId(currentUser.child_ids[0]);
    }
  }, [currentUser]);

  if (!currentUser) {
    return <Login />;
  }

  if (isTenantBlocked) {
    return (
      <div className="matching-login-page">
        <div className="matching-login-card" style={{ textAlign: 'center' }}>
          <div className="matching-inline-error">
            <span className="matching-inline-error-icon">✕</span>
            <span>Institution Deactivated by Super Admin</span>
          </div>
          <p style={{ color: '#64748b', fontSize: 13.5, marginBottom: 20 }}>
            Access and visibility for this school/college have been suspended by the Super Admin.
          </p>
          <button type="button" className="matching-signin-btn" onClick={logout}>
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  const deniedCard = (label) => (
    <div className="erp-card" style={{ textAlign: 'center', padding: 36 }}>
      <h3 style={{ margin: '0 0 8px', color: '#ef4444' }}>Access Denied by Role Policy</h3>
      <p style={{ color: '#64748b', margin: 0 }}>
        Your account does not have permission to view <strong>{label}</strong>. Contact your
        Institution Admin to grant access in Roles or User Permissions.
      </p>
    </div>
  );

  const renderScreen = () => {
    switch (activeTab) {
      case 'super_dashboard':
        return <SuperAdminModule mode="super_dashboard" onNavigateTab={setActiveTab} />;
      case 'super_institutions':
        return <SuperAdminModule mode="institutions" onNavigateTab={setActiveTab} />;
      case 'master_roles':
        return hasPermission('master_roles', 'view') ? <RolesModule /> : deniedCard('Master: Roles');
      case 'master_statuses':
        return hasPermission('master_statuses', 'view') ? <MasterStatusesModule /> : deniedCard('Master: Statuses');
      case 'master_classes':
      case 'academics':
        return hasPermission('master_classes', 'view') ? <AcademicMastersModule initialSubTab="programs" /> : deniedCard('Master: Classes');
      case 'master_sections':
        return hasPermission('master_sections', 'view') ? <AcademicMastersModule initialSubTab="divisions" /> : deniedCard('Master: Sections');
      case 'master_subjects':
        return hasPermission('master_subjects', 'view') ? <AcademicMastersModule initialSubTab="subjects" /> : deniedCard('Master: Subjects');
      case 'master_years':
        return hasPermission('master_years', 'view') ? <AcademicMastersModule initialSubTab="years" /> : deniedCard('Master: Academic Years');
      case 'institution_setup':
        return hasPermission('master_setup', 'view') ? <AcademicMastersModule initialSubTab="config" /> : deniedCard('Master: School / College Setup');
      case 'users':
        return hasPermission('users', 'view') ? <UsersModule /> : deniedCard('Users Management');
      case 'students':
        return hasPermission('students', 'view') ? <StudentsModule /> : deniedCard('Student Admissions');
      case 'attendance':
        return hasPermission('attendance', 'view') ? <AttendanceModule selectedChildId={selectedChildId} /> : deniedCard('Attendance');
      case 'leaves':
        return hasPermission('leaves', 'view') ? <LeavesModule selectedChildId={selectedChildId} /> : deniedCard('Leaves');
      case 'timetable':
        return hasPermission('timetable', 'view') ? <TimetableModule /> : deniedCard('Timetable');
      case 'exams':
        return hasPermission('exams', 'view') ? <ExamsModule selectedChildId={selectedChildId} /> : deniedCard('Examinations');
      case 'fees':
        return hasPermission('fees', 'view') ? <FeesModule selectedChildId={selectedChildId} /> : deniedCard('Fees');
      case 'library':
        return hasPermission('library', 'view') ? <LibraryModule selectedChildId={selectedChildId} /> : deniedCard('Library');
      case 'transport':
        return hasPermission('transport', 'view') ? <TransportModule selectedChildId={selectedChildId} /> : deniedCard('Student Bus');
      case 'sports':
        return hasPermission('sports', 'view') ? <SportsModule selectedChildId={selectedChildId} /> : deniedCard('Sports & Clubs');
      case 'notices':
        return hasPermission('notices', 'view') ? <CommunicationModule mode="notices" /> : deniedCard('Notices');
      case 'events':
        return hasPermission('events', 'view') ? <CommunicationModule mode="events" /> : deniedCard('Events');
      case 'reports':
        return hasPermission('reports', 'view') ? <ReportsModule /> : deniedCard('Reports');
      case 'profile':
        return <ProfileModule />;
      case 'dashboard':
      default:
        return (
          <DashboardModule
            selectedChildId={selectedChildId}
            setSelectedChildId={setSelectedChildId}
            onNavigateTab={setActiveTab}
          />
        );
    }
  };

  return (
    <AppLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      {renderScreen()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <PortalRouter />
    </AppProvider>
  );
}
