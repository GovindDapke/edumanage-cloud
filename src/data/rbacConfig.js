export const PERMISSION_MODULES = [
  { key: 'students', label: 'Student Admissions' },
  { key: 'attendance', label: 'Daily Attendance' },
  { key: 'homework', label: 'Homework & Assignments' },
  { key: 'leaves', label: 'Leave Management' },
  { key: 'timetable', label: 'Timetable' },
  { key: 'exams', label: 'Examinations & Marks' },
  { key: 'fees', label: 'Fees & Invoices' },
  { key: 'expenses', label: 'Expenses & Accounting' },
  { key: 'payroll', label: 'Staff Attendance & Payroll' },
  { key: 'front_desk', label: 'Front Desk & Reception' },
  { key: 'library', label: 'Library' },
  { key: 'lab', label: 'Laboratory & Equipment' },
  { key: 'transport', label: 'Student Bus' },
  { key: 'sports', label: 'Sports & Clubs' },
  { key: 'community', label: 'Chat, Complaints & Discipline' },
  { key: 'notices', label: 'Notices & WhatsApp' },
  { key: 'events', label: 'Events & Holidays' },
  { key: 'reports', label: 'Reports & Analytics' },
  { key: 'audit_recycle', label: 'Activity Logs & Recycle Bin' },
  { key: 'users', label: 'User Management' },
  { key: 'master_classes', label: 'Master: Classes' },
  { key: 'master_sections', label: 'Master: Sections' },
  { key: 'master_subjects', label: 'Master: Subjects' },
  { key: 'master_years', label: 'Master: Academic Years' },
  { key: 'master_roles', label: 'Master: Roles & Permissions' },
  { key: 'master_statuses', label: 'Master: Statuses Table' },
  { key: 'master_setup', label: 'Master: Institution Setup' },
];

export const PERMISSION_ACTIONS = ['view', 'create', 'edit', 'delete'];

export function buildFullPermissions(actions = ['view', 'create', 'edit', 'delete']) {
  const perms = {};
  PERMISSION_MODULES.forEach((m) => {
    perms[m.key] = {
      view: actions.includes('view'),
      create: actions.includes('create'),
      edit: actions.includes('edit'),
      delete: actions.includes('delete'),
    };
  });
  return perms;
}
