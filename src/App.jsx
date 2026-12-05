import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import AppLayout from './components/AppLayout';
import Login from './components/Login';

const AcademicMastersModule = lazy(() => import('./modules/AcademicMastersModule'));
const AttendanceModule = lazy(() => import('./modules/AttendanceModule'));
const AuditRecycleModule = lazy(() => import('./modules/AuditRecycleModule'));
const CampusConnectModule = lazy(() => import('./modules/CampusConnectModule'));
const CommunicationModule = lazy(() => import('./modules/CommunicationModule'));
const DashboardModule = lazy(() => import('./modules/DashboardModule'));
const ExamsModule = lazy(() => import('./modules/ExamsModule'));
const FeesModule = lazy(() => import('./modules/FeesModule'));
const FrontDeskModule = lazy(() => import('./modules/FrontDeskModule'));
const HomeworkModule = lazy(() => import('./modules/HomeworkModule'));
const LabModule = lazy(() => import('./modules/LabModule'));
const LeavesModule = lazy(() => import('./modules/LeavesModule'));
const LibraryModule = lazy(() => import('./modules/LibraryModule'));
const MasterStatusesModule = lazy(() => import('./modules/MasterStatusesModule'));
const ProfileModule = lazy(() => import('./modules/ProfileModule'));
const ReportsModule = lazy(() => import('./modules/ReportsModule'));
const RolesModule = lazy(() => import('./modules/RolesModule'));
const SportsModule = lazy(() => import('./modules/SportsModule'));
const StaffPayrollModule = lazy(() => import('./modules/StaffPayrollModule'));
const StudentsModule = lazy(() => import('./modules/StudentsModule'));
const SuperAdminModule = lazy(() => import('./modules/SuperAdminModule'));
const TimetableModule = lazy(() => import('./modules/TimetableModule'));
const TransportModule = lazy(() => import('./modules/TransportModule'));
const UsersModule = lazy(() => import('./modules/UsersModule'));

const TAB_TO_PATH = {
  super_dashboard: '/super-dashboard',
  super_institutions: '/institutions',
  super_schools: '/schools',
  super_colleges: '/colleges',
  super_blocked: '/blocked-institutions',
  dashboard: '/dashboard',
  profile: '/profile',
  master_roles: '/master/roles',
  master_statuses: '/master/statuses',
  master_classes: '/master/classes',
  academics: '/master/classes',
  master_sections: '/master/sections',
  master_subjects: '/master/subjects',
  master_years: '/master/years',
  institution_setup: '/master/setup',
  users: '/users',
  students: '/students',
  attendance: '/attendance',
  homework: '/homework',
  leaves: '/leaves',
  timetable: '/timetable',
  exams: '/exams',
  fees: '/fees',
  payroll: '/payroll',
  front_desk: '/front-desk',
  lab: '/laboratory',
  library: '/library',
  transport: '/transport',
  sports: '/sports',
  community: '/community',
  notices: '/notices',
  events: '/events',
  audit_recycle: '/audit-recycle',
  reports: '/reports',
};

const PATH_TO_TAB = Object.entries(TAB_TO_PATH).reduce((acc, [tab, path]) => {
  if (!acc[path]) acc[path] = tab;
  return acc;
}, {});

function getInitialTabFromUrl() {
  if (typeof window === 'undefined') return 'dashboard';
  const cleanPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  return PATH_TO_TAB[cleanPath] || null;
}

function PortalRouter() {
  const { currentUser, isTenantBlocked, hasPermission, logout } = useApp();
  const [activeTab, setActiveTabState] = useState(() => getInitialTabFromUrl() || 'dashboard');
  const [selectedChildId, setSelectedChildId] = useState('');
  const prevUserIdRef = useRef(currentUser?.id || null);

  const navigateTab = useCallback((nextTab, replace = false) => {
    setActiveTabState(nextTab);
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const nextPath = TAB_TO_PATH[nextTab] || '/dashboard';
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({ tab: nextTab }, '', nextPath);
      } else {
        window.history.pushState({ tab: nextTab }, '', nextPath);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handlePopState = () => {
      const matched = getInitialTabFromUrl();
      if (matched) setActiveTabState(matched);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!currentUser) {
      prevUserIdRef.current = null;
      return;
    }

    const userChanged = prevUserIdRef.current !== currentUser.id;
    prevUserIdRef.current = currentUser.id;

    if (userChanged) {
      const urlTab = getInitialTabFromUrl();
      const defaultTab = currentUser.role === 'SUPER_ADMIN' ? 'super_dashboard' : 'dashboard';
      const isSuperOnlyTab = ['super_dashboard', 'super_institutions', 'super_schools', 'super_colleges', 'super_blocked'].includes(urlTab);
      const targetTab =
        urlTab && (!isSuperOnlyTab || currentUser.role === 'SUPER_ADMIN') ? urlTab : defaultTab;
      navigateTab(targetTab, true);
    }

    if (currentUser.role === 'PARENT' && currentUser.child_ids?.length) {
      setSelectedChildId((prev) => prev || currentUser.child_ids[0]);
    }
  }, [currentUser, navigateTab]);

  if (!currentUser) {
    return <Login />;
  }

  if (isTenantBlocked) {
    return (
      <div className="matching-login-page">
        <div className="matching-login-card" style={{ textAlign: 'center' }}>
          <div className="matching-inline-error">
            <span className="matching-inline-error-icon">✕</span>
            <span>Institution Blocked by Super Admin</span>
          </div>
          <p style={{ color: '#64748b', fontSize: 13.5, marginBottom: 20 }}>
            Access for this institution has been blocked by the Super Admin.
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
        return <SuperAdminModule mode="super_dashboard" onNavigateTab={navigateTab} />;
      case 'super_institutions':
        return <SuperAdminModule mode="institutions" onNavigateTab={navigateTab} />;
      case 'super_schools':
        return <SuperAdminModule mode="schools" onNavigateTab={navigateTab} />;
      case 'super_colleges':
        return <SuperAdminModule mode="colleges" onNavigateTab={navigateTab} />;
      case 'super_blocked':
        return <SuperAdminModule mode="blocked" onNavigateTab={navigateTab} />;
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
        return hasPermission('master_setup', 'view') ? <AcademicMastersModule initialSubTab="config" /> : deniedCard('Master: Institution Setup');
      case 'users':
        return hasPermission('users', 'view') ? <UsersModule /> : deniedCard('Users Management');
      case 'students':
        return hasPermission('students', 'view') ? <StudentsModule /> : deniedCard('Student Admissions');
      case 'attendance':
        return hasPermission('attendance', 'view') ? <AttendanceModule selectedChildId={selectedChildId} /> : deniedCard('Attendance');
      case 'homework':
        return hasPermission('homework', 'view') ? <HomeworkModule selectedChildId={selectedChildId} /> : deniedCard('Homework & Assignments');
      case 'leaves':
        return hasPermission('leaves', 'view') ? <LeavesModule selectedChildId={selectedChildId} /> : deniedCard('Leaves');
      case 'timetable':
        return hasPermission('timetable', 'view') ? <TimetableModule /> : deniedCard('Timetable');
      case 'exams':
        return hasPermission('exams', 'view') ? <ExamsModule selectedChildId={selectedChildId} /> : deniedCard('Examinations');
      case 'fees':
        return hasPermission('fees', 'view') ? <FeesModule selectedChildId={selectedChildId} /> : deniedCard('Fees');
      case 'payroll':
        return hasPermission('payroll', 'view') ? <StaffPayrollModule /> : deniedCard('Staff Attendance & Payroll');
      case 'front_desk':
        return hasPermission('front_desk', 'view') ? <FrontDeskModule /> : deniedCard('Front Desk & Security');
      case 'lab':
        return hasPermission('lab', 'view') ? <LabModule /> : deniedCard('Laboratory & Practicals');
      case 'library':
        return hasPermission('library', 'view') ? <LibraryModule selectedChildId={selectedChildId} /> : deniedCard('Library');
      case 'transport':
        return hasPermission('transport', 'view') ? <TransportModule selectedChildId={selectedChildId} /> : deniedCard('Student Bus');
      case 'sports':
        return hasPermission('sports', 'view') ? <SportsModule selectedChildId={selectedChildId} /> : deniedCard('Sports & Clubs');
      case 'community':
        return hasPermission('community', 'view') ? <CampusConnectModule /> : deniedCard('Campus Connect & Discipline');
      case 'audit_recycle':
        return hasPermission('audit_recycle', 'view') ? <AuditRecycleModule /> : deniedCard('Activity Audit & Recycle Bin');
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
            onNavigateTab={navigateTab}
          />
        );
    }
  };

  return (
    <AppLayout activeTab={activeTab} setActiveTab={navigateTab}>
      <Suspense fallback={<div className="erp-card" style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>Loading module...</div>}>
        {renderScreen()}
      </Suspense>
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
