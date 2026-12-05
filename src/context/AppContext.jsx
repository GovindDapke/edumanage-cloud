import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ACADEMIC_YEARS,
  INITIAL_ATTENDANCE,
  INITIAL_DIVISIONS,
  INITIAL_EVENTS,
  INITIAL_EXAM_MARKS,
  INITIAL_FEES,
  INITIAL_FEE_RECEIPTS,
  INITIAL_INSTITUTIONS,
  INITIAL_LEAVES,
  INITIAL_MASTER_STATUSES,
  INITIAL_NOTICES,
  INITIAL_PROGRAMS,
  INITIAL_ROLES,
  INITIAL_STUDENTS,
  INITIAL_SUBJECTS,
  INITIAL_TIMETABLE,
  INITIAL_USERS,
} from '../data/seedData';
import {
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ADMISSION_INQUIRIES,
  INITIAL_APPOINTMENTS,
  INITIAL_BUS_ALLOCATIONS,
  INITIAL_BUS_ROUTES,
  INITIAL_CALL_LOGS,
  INITIAL_CHAT_GROUPS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_CLASS_ACTIVITIES,
  INITIAL_COMPLAINTS,
  INITIAL_COURIER_LOGS,
  INITIAL_DISCIPLINE,
  INITIAL_EXAM_DUTIES,
  INITIAL_EXAM_SCHEDULES,
  INITIAL_EXPENSES,
  INITIAL_EXTRA_CLASSES,
  INITIAL_FEE_STRUCTURES,
  INITIAL_HISTORICAL_MARKS,
  INITIAL_HOMEWORK,
  INITIAL_HOMEWORK_SUBMISSIONS,
  INITIAL_LAB_BOOKINGS,
  INITIAL_LAB_ISSUES,
  INITIAL_LAB_ITEMS,
  INITIAL_LAB_MAINTENANCE,
  INITIAL_LIBRARY_BOOKS,
  INITIAL_LIBRARY_ISSUES,
  INITIAL_MALPRACTICE_LOGS,
  INITIAL_PAYROLL,
  INITIAL_PICKUP_REQUESTS,
  INITIAL_QUESTION_PAPERS,
  INITIAL_RECYCLE_BIN,
  INITIAL_SPORTS_CLUBS,
  INITIAL_SPORTS_PARTICIPATIONS,
  INITIAL_STAFF_ATTENDANCE,
  INITIAL_SUBSTITUTIONS,
  INITIAL_SYLLABUS_BOOKS,
  INITIAL_TEACHER_RATINGS,
  INITIAL_VISITORS,
} from '../data/extraSeedData';

const STORAGE_PREFIX = 'edumanage_v7_';

function usePersistedState(key, initialValue) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      return raw ? JSON.parse(raw) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [key, state]);

  return [state, setState];
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [institutions, setInstitutions] = usePersistedState('institutions', INITIAL_INSTITUTIONS);
  const [masterStatuses, setMasterStatuses] = usePersistedState('masterStatuses', INITIAL_MASTER_STATUSES);
  const [roles, setRoles] = usePersistedState('roles', INITIAL_ROLES);
  const [academicYears, setAcademicYears] = usePersistedState('academicYears', INITIAL_ACADEMIC_YEARS);
  const [programs, setPrograms] = usePersistedState('programs', INITIAL_PROGRAMS);
  const [divisions, setDivisions] = usePersistedState('divisions', INITIAL_DIVISIONS);
  const [subjects, setSubjects] = usePersistedState('subjects', INITIAL_SUBJECTS);
  const [users, setUsers] = usePersistedState('users', INITIAL_USERS);
  const [students, setStudents] = usePersistedState('students', INITIAL_STUDENTS);
  const [attendance, setAttendance] = usePersistedState('attendance', INITIAL_ATTENDANCE);
  const [leaves, setLeaves] = usePersistedState('leaves', INITIAL_LEAVES);
  const [timetable, setTimetable] = usePersistedState('timetable', INITIAL_TIMETABLE);
  const [examSchedules, setExamSchedules] = usePersistedState('examSchedules', INITIAL_EXAM_SCHEDULES);
  const [examMarks, setExamMarks] = usePersistedState('examMarks', INITIAL_EXAM_MARKS);
  const [fees, setFees] = usePersistedState('fees', INITIAL_FEES);
  const [feeReceipts, setFeeReceipts] = usePersistedState('feeReceipts', INITIAL_FEE_RECEIPTS);
  const [libraryBooks, setLibraryBooks] = usePersistedState('libraryBooks', INITIAL_LIBRARY_BOOKS);
  const [libraryIssues, setLibraryIssues] = usePersistedState('libraryIssues', INITIAL_LIBRARY_ISSUES);
  const [busRoutes, setBusRoutes] = usePersistedState('busRoutes', INITIAL_BUS_ROUTES);
  const [busAllocations, setBusAllocations] = usePersistedState('busAllocations', INITIAL_BUS_ALLOCATIONS);
  const [sportsClubs, setSportsClubs] = usePersistedState('sportsClubs', INITIAL_SPORTS_CLUBS);
  const [sportsParticipations, setSportsParticipations] = usePersistedState('sportsParticipations', INITIAL_SPORTS_PARTICIPATIONS);
  const [notices, setNotices] = usePersistedState('notices', INITIAL_NOTICES);
  const [events, setEvents] = usePersistedState('events', INITIAL_EVENTS);
  const [homework, setHomework] = usePersistedState('homework', INITIAL_HOMEWORK);
  const [homeworkSubmissions, setHomeworkSubmissions] = usePersistedState('homeworkSubmissions', INITIAL_HOMEWORK_SUBMISSIONS);
  const [staffAttendance, setStaffAttendance] = usePersistedState('staffAttendance', INITIAL_STAFF_ATTENDANCE);
  const [payroll, setPayroll] = usePersistedState('payroll', INITIAL_PAYROLL);
  const [feeStructures, setFeeStructures] = usePersistedState('feeStructures', INITIAL_FEE_STRUCTURES);
  const [admissionInquiries, setAdmissionInquiries] = usePersistedState('admissionInquiries', INITIAL_ADMISSION_INQUIRIES);
  const [visitors, setVisitors] = usePersistedState('visitors', INITIAL_VISITORS);
  const [pickupRequests, setPickupRequests] = usePersistedState('pickupRequests', INITIAL_PICKUP_REQUESTS);
  const [courierLogs, setCourierLogs] = usePersistedState('courierLogs', INITIAL_COURIER_LOGS);
  const [appointments, setAppointments] = usePersistedState('appointments', INITIAL_APPOINTMENTS);
  const [labItems, setLabItems] = usePersistedState('labItems', INITIAL_LAB_ITEMS);
  const [labIssues, setLabIssues] = usePersistedState('labIssues', INITIAL_LAB_ISSUES);
  const [labBookings, setLabBookings] = usePersistedState('labBookings', INITIAL_LAB_BOOKINGS);
  const [labMaintenance, setLabMaintenance] = usePersistedState('labMaintenance', INITIAL_LAB_MAINTENANCE);
  const [expenses, setExpenses] = usePersistedState('expenses', INITIAL_EXPENSES);
  const [complaints, setComplaints] = usePersistedState('complaints', INITIAL_COMPLAINTS);
  const [disciplineRecords, setDisciplineRecords] = usePersistedState('disciplineRecords', INITIAL_DISCIPLINE);
  const [teacherRatings, setTeacherRatings] = usePersistedState('teacherRatings', INITIAL_TEACHER_RATINGS);
  const [chatGroups, setChatGroups] = usePersistedState('chatGroups', INITIAL_CHAT_GROUPS);
  const [chatMessages, setChatMessages] = usePersistedState('chatMessages', INITIAL_CHAT_MESSAGES);
  const [extraClasses, setExtraClasses] = usePersistedState('extraClasses', INITIAL_EXTRA_CLASSES);
  const [syllabusBooks, setSyllabusBooks] = usePersistedState('syllabusBooks', INITIAL_SYLLABUS_BOOKS);
  const [activityLogs, setActivityLogs] = usePersistedState('activityLogs', INITIAL_ACTIVITY_LOGS);
  const [recycleBin, setRecycleBin] = usePersistedState('recycleBin', INITIAL_RECYCLE_BIN);
  const [substitutions, setSubstitutions] = usePersistedState('substitutions', INITIAL_SUBSTITUTIONS);
  const [questionPapers, setQuestionPapers] = usePersistedState('questionPapers', INITIAL_QUESTION_PAPERS);
  const [examDuties, setExamDuties] = usePersistedState('examDuties', INITIAL_EXAM_DUTIES);
  const [malpracticeLogs, setMalpracticeLogs] = usePersistedState('malpracticeLogs', INITIAL_MALPRACTICE_LOGS);
  const [callLogs, setCallLogs] = usePersistedState('callLogs', INITIAL_CALL_LOGS);
  const [classActivities, setClassActivities] = usePersistedState('classActivities', INITIAL_CLASS_ACTIVITIES);
  const [historicalMarks, setHistoricalMarks] = usePersistedState('historicalMarks', INITIAL_HISTORICAL_MARKS);
  const [language, setLanguage] = usePersistedState('language', 'en');

  const [currentUser, setCurrentUser] = usePersistedState('currentUser', null);
  const [superAdminSelectedTenantId, setSuperAdminSelectedTenantId] = useState('TENANT_ABC');
  const [attPopupDismissed, setAttPopupDismissed] = useState(false);

  // Auto-purge Recycle Bin items older than 15 days
  useEffect(() => {
    const nowMs = Date.now();
    const maxAgeMs = 15 * 24 * 60 * 60 * 1000;
    setRecycleBin((prev) => {
      const next = prev.filter((item) => {
        const dt = item.deleted_at ? Date.parse(item.deleted_at) : nowMs;
        return Number.isNaN(dt) || nowMs - dt <= maxAgeMs;
      });
      return next.length === prev.length ? prev : next;
    });
  }, []);

  const activeTenantId = useMemo(() => {
    if (!currentUser) return '';
    if (currentUser.role === 'SUPER_ADMIN') return superAdminSelectedTenantId;
    return currentUser.tenant_id;
  }, [currentUser, superAdminSelectedTenantId]);

  const activeInstitution = useMemo(
    () => institutions.find((inst) => inst.id === activeTenantId) || null,
    [institutions, activeTenantId]
  );

  const isTenantAdminDeactivated = (tenantId) => {
    const admins = users.filter((u) => u.tenant_id === tenantId && u.role === 'INSTITUTION_ADMIN');
    return admins.length > 0 && admins.every((a) => !a.is_active || a.status_code === 'INACTIVE');
  };

  const isTenantBlocked = useMemo(() => {
    if (!currentUser || currentUser.role === 'SUPER_ADMIN') return false;
    const inst = institutions.find((i) => i.id === currentUser.tenant_id);
    if (!inst || !inst.is_active || inst.status_code === 'SUSPENDED') return true;
    return isTenantAdminDeactivated(currentUser.tenant_id);
  }, [currentUser, institutions, users]);

  const getModuleStatuses = (tenantId, moduleKey, activeOnly = true) => {
    const mergedMap = new Map();
    masterStatuses
      .filter((s) => s.tenant_id === 'GLOBAL' && s.module_key === moduleKey)
      .forEach((s) => mergedMap.set(s.status_code, s));
    if (tenantId && tenantId !== 'GLOBAL') {
      masterStatuses
        .filter((s) => s.tenant_id === tenantId && s.module_key === moduleKey)
        .forEach((s) => mergedMap.set(s.status_code, s));
    }
    return Array.from(mergedMap.values())
      .filter((s) => (activeOnly ? s.is_active : true))
      .sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
  };

  const getStatusOptions = (tenantId, moduleKey, activeOnly = true) =>
    getModuleStatuses(tenantId, moduleKey, activeOnly).map((s) => ({
      value: s.status_code,
      label: s.label,
      sublabel: s.tenant_id === 'GLOBAL' ? 'Global' : 'Custom',
      color: s.color,
    }));

  const getStatusMeta = (tenantId, moduleKey, statusCode) => {
    const all = getModuleStatuses(tenantId, moduleKey, false);
    const match = all.find((s) => s.status_code === statusCode);
    if (match) return match;
    return { status_code: statusCode, label: statusCode || 'Unknown', color: 'slate' };
  };

  const loginAsUser = (userId) => {
    const found = users.find((u) => u.id === userId);
    if (!found) return { ok: false, message: 'User account not found.' };
    if (!found.is_active || found.status_code === 'INACTIVE') {
      return { ok: false, message: 'Your user account has been deactivated by your administrator.' };
    }
    if (found.role !== 'SUPER_ADMIN') {
      const inst = institutions.find((i) => i.id === found.tenant_id);
      if (!inst || !inst.is_active || inst.status_code === 'SUSPENDED') {
        return {
          ok: false,
          message: `Access Blocked: "${inst?.name || 'This institution'}" has been blocked by the Super Admin.`,
        };
      }
      if (isTenantAdminDeactivated(found.tenant_id)) {
        return {
          ok: false,
          message: `Access Suspended: The Institution Admin for "${inst?.name || 'this school'}" has been deactivated by Super Admin.`,
        };
      }
    }
    setCurrentUser(found);
    if (found.role === 'SUPER_ADMIN') {
      const firstActive = institutions.find((i) => i.is_active);
      setSuperAdminSelectedTenantId(firstActive ? firstActive.id : institutions[0]?.id || '');
    }
    return { ok: true, user: found };
  };

  const loginWithCredentials = (email, password) => {
    const normalized = email.trim().toLowerCase();
    const found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) {
      return { ok: false, message: 'Invalid email or user not found.' };
    }
    if (!password || password.length < 3) {
      return { ok: false, message: 'Please enter a valid password.' };
    }
    if (found.password && found.password !== password) {
      return { ok: false, message: 'Incorrect password. Please try again.' };
    }
    return loginAsUser(found.id);
  };

  const updateOwnProfile = (updates) => {
    if (!currentUser) return { ok: false, message: 'Not signed in.' };
    const nextEmail = (updates.email ?? currentUser.email ?? '').trim().toLowerCase();
    if (!nextEmail) return { ok: false, message: 'Email address is required.' };
    const duplicate = users.find(
      (u) => u.id !== currentUser.id && u.email.toLowerCase() === nextEmail
    );
    if (duplicate) {
      return { ok: false, message: 'Another account already uses this email address.' };
    }
    const updatedUser = {
      ...currentUser,
      ...updates,
      email: nextEmail,
    };
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? updatedUser : u)));
    setCurrentUser(updatedUser);
    return { ok: true, user: updatedUser };
  };

  const changeOwnPassword = (currentPassword, newPassword) => {
    if (!currentUser) return { ok: false, message: 'Not signed in.' };
    const expected = currentUser.password || 'admin123';
    if (currentPassword !== expected) {
      return { ok: false, message: 'Current password does not match.' };
    }
    if (!newPassword || newPassword.length < 6) {
      return { ok: false, message: 'New password must be at least 6 characters long.' };
    }
    const updatedUser = { ...currentUser, password: newPassword };
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? updatedUser : u)));
    setCurrentUser(updatedUser);
    return { ok: true };
  };

  const logout = () => {
    setCurrentUser(null);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState({}, '', '/');
    }
  };

  const resetDemoData = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(STORAGE_PREFIX)) localStorage.removeItem(k);
      });
    } catch {
      // ignore
    }
    setInstitutions(INITIAL_INSTITUTIONS);
    setMasterStatuses(INITIAL_MASTER_STATUSES);
    setRoles(INITIAL_ROLES);
    setAcademicYears(INITIAL_ACADEMIC_YEARS);
    setPrograms(INITIAL_PROGRAMS);
    setDivisions(INITIAL_DIVISIONS);
    setSubjects(INITIAL_SUBJECTS);
    setUsers(INITIAL_USERS);
    setStudents(INITIAL_STUDENTS);
    setAttendance(INITIAL_ATTENDANCE);
    setLeaves(INITIAL_LEAVES);
    setTimetable(INITIAL_TIMETABLE);
    setExamSchedules(INITIAL_EXAM_SCHEDULES);
    setExamMarks(INITIAL_EXAM_MARKS);
    setFees(INITIAL_FEES);
    setFeeReceipts(INITIAL_FEE_RECEIPTS);
    setLibraryBooks(INITIAL_LIBRARY_BOOKS);
    setLibraryIssues(INITIAL_LIBRARY_ISSUES);
    setBusRoutes(INITIAL_BUS_ROUTES);
    setBusAllocations(INITIAL_BUS_ALLOCATIONS);
    setSportsClubs(INITIAL_SPORTS_CLUBS);
    setSportsParticipations(INITIAL_SPORTS_PARTICIPATIONS);
    setNotices(INITIAL_NOTICES);
    setEvents(INITIAL_EVENTS);
    setHomework(INITIAL_HOMEWORK);
    setHomeworkSubmissions(INITIAL_HOMEWORK_SUBMISSIONS);
    setStaffAttendance(INITIAL_STAFF_ATTENDANCE);
    setPayroll(INITIAL_PAYROLL);
    setFeeStructures(INITIAL_FEE_STRUCTURES);
    setAdmissionInquiries(INITIAL_ADMISSION_INQUIRIES);
    setVisitors(INITIAL_VISITORS);
    setPickupRequests(INITIAL_PICKUP_REQUESTS);
    setCourierLogs(INITIAL_COURIER_LOGS);
    setAppointments(INITIAL_APPOINTMENTS);
    setLabItems(INITIAL_LAB_ITEMS);
    setLabIssues(INITIAL_LAB_ISSUES);
    setLabBookings(INITIAL_LAB_BOOKINGS);
    setLabMaintenance(INITIAL_LAB_MAINTENANCE);
    setExpenses(INITIAL_EXPENSES);
    setComplaints(INITIAL_COMPLAINTS);
    setDisciplineRecords(INITIAL_DISCIPLINE);
    setTeacherRatings(INITIAL_TEACHER_RATINGS);
    setChatGroups(INITIAL_CHAT_GROUPS);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setExtraClasses(INITIAL_EXTRA_CLASSES);
    setSyllabusBooks(INITIAL_SYLLABUS_BOOKS);
    setActivityLogs(INITIAL_ACTIVITY_LOGS);
    setRecycleBin(INITIAL_RECYCLE_BIN);
    setSubstitutions(INITIAL_SUBSTITUTIONS);
    setQuestionPapers(INITIAL_QUESTION_PAPERS);
    setExamDuties(INITIAL_EXAM_DUTIES);
    setMalpracticeLogs(INITIAL_MALPRACTICE_LOGS);
    setCallLogs(INITIAL_CALL_LOGS);
    setClassActivities(INITIAL_CLASS_ACTIVITIES);
    setHistoricalMarks(INITIAL_HISTORICAL_MARKS);
    setCurrentUser(null);
  };

  const logActivity = (moduleName, action, details) => {
    setActivityLogs((prev) => [
      {
        id: `ACT-${Date.now()}`,
        tenant_id: activeTenantId || 'GLOBAL',
        user_name: currentUser?.name || 'System',
        role: currentUser?.role || 'SYSTEM',
        module: moduleName,
        action,
        details,
        timestamp: new Date().toLocaleString('en-IN'),
      },
      ...prev.slice(0, 199),
    ]);
  };

  const moveToRecycleBin = (entityType, label, payload) => {
    const binItem = {
      id: `BIN-${Date.now()}`,
      tenant_id: activeTenantId || 'GLOBAL',
      entity_type: entityType,
      label,
      deleted_by: currentUser?.name || 'Admin',
      deleted_at: new Date().toISOString().slice(0, 10),
      expires_in_days: 15,
      payload,
    };
    setRecycleBin((prev) => [binItem, ...prev]);
    logActivity(entityType, 'Moved to Recycle Bin', label);
  };

  const resetPasswordByEmail = (email, newPassword) => {
    const normalized = (email || '').trim().toLowerCase();
    const target = users.find((u) => u.email.toLowerCase() === normalized);
    if (!target) return { ok: false, message: 'No portal account found with this email.' };
    if (!newPassword || newPassword.length < 6) {
      return { ok: false, message: 'Password must be at least 6 characters.' };
    }
    setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, password: newPassword } : u)));
    return { ok: true, user: target };
  };

  const getUserPermissions = (user) => {
    if (!user) return {};
    if (user.role === 'SUPER_ADMIN') return null;
    const roleObj = roles.find(
      (r) =>
        r.code === user.role &&
        (r.tenant_id === 'GLOBAL' || r.tenant_id === user.tenant_id) &&
        r.is_active
    );
    const basePerms = roleObj?.permissions || {};
    const overrides = user.permission_overrides || {};
    const merged = {};
    Object.keys({ ...basePerms, ...overrides }).forEach((mod) => {
      merged[mod] = {
        ...(basePerms[mod] || { view: false, create: false, edit: false, delete: false }),
        ...(overrides[mod] || {}),
      };
    });
    return merged;
  };

  const hasPermission = (moduleKey, action = 'view') => {
    if (!currentUser) return false;
    if (currentUser.role === 'SUPER_ADMIN') return true;
    const tenantEnabled = activeInstitution?.enabled_modules || [];
    const academicMasters = ['master_classes', 'master_sections', 'master_subjects', 'master_years'];
    if (academicMasters.includes(moduleKey)) {
      if (!tenantEnabled.includes('academics')) return false;
    } else if (!['users', 'master_roles', 'master_statuses', 'master_setup'].includes(moduleKey)) {
      if (!tenantEnabled.includes(moduleKey)) return false;
    }
    const perms = getUserPermissions(currentUser);
    return Boolean(perms?.[moduleKey]?.[action]);
  };

  return (
    <AppContext.Provider
      value={{
        institutions, setInstitutions,
        masterStatuses, setMasterStatuses,
        roles, setRoles,
        academicYears, setAcademicYears,
        programs, setPrograms,
        divisions, setDivisions,
        subjects, setSubjects,
        users, setUsers,
        students, setStudents,
        attendance, setAttendance,
        leaves, setLeaves,
        timetable, setTimetable,
        examSchedules, setExamSchedules,
        examMarks, setExamMarks,
        fees, setFees,
        feeReceipts, setFeeReceipts,
        libraryBooks, setLibraryBooks,
        libraryIssues, setLibraryIssues,
        busRoutes, setBusRoutes,
        busAllocations, setBusAllocations,
        sportsClubs, setSportsClubs,
        sportsParticipations, setSportsParticipations,
        notices, setNotices,
        events, setEvents,
        homework, setHomework,
        homeworkSubmissions, setHomeworkSubmissions,
        staffAttendance, setStaffAttendance,
        payroll, setPayroll,
        feeStructures, setFeeStructures,
        admissionInquiries, setAdmissionInquiries,
        visitors, setVisitors,
        pickupRequests, setPickupRequests,
        courierLogs, setCourierLogs,
        appointments, setAppointments,
        labItems, setLabItems,
        labIssues, setLabIssues,
        labBookings, setLabBookings,
        labMaintenance, setLabMaintenance,
        expenses, setExpenses,
        complaints, setComplaints,
        disciplineRecords, setDisciplineRecords,
        teacherRatings, setTeacherRatings,
        chatGroups, setChatGroups,
        chatMessages, setChatMessages,
        extraClasses, setExtraClasses,
        syllabusBooks, setSyllabusBooks,
        activityLogs, setActivityLogs,
        recycleBin, setRecycleBin,
        substitutions, setSubstitutions,
        questionPapers, setQuestionPapers,
        examDuties, setExamDuties,
        malpracticeLogs, setMalpracticeLogs,
        callLogs, setCallLogs,
        classActivities, setClassActivities,
        historicalMarks, setHistoricalMarks,
        attPopupDismissed, setAttPopupDismissed,
        language, setLanguage,
        logActivity,
        moveToRecycleBin,
        resetPasswordByEmail,
        currentUser,
        activeTenantId,
        activeInstitution,
        superAdminSelectedTenantId,
        setSuperAdminSelectedTenantId,
        isTenantBlocked,
        getModuleStatuses,
        getStatusOptions,
        getStatusMeta,
        getUserPermissions,
        hasPermission,
        loginAsUser,
        loginWithCredentials,
        updateOwnProfile,
        changeOwnPassword,
        logout,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
