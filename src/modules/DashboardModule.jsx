import React from 'react';
import { Award, Bell, BookMarked, BookOpen, Bus, Calendar, CalendarDays, CheckSquare, CreditCard, GraduationCap, MessageSquare, PlaneTakeoff, ShieldCheck, Sliders, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';

export default function DashboardModule({ selectedChildId, setSelectedChildId, onNavigateTab }) {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    students,
    users,
    programs,
    attendance,
    fees,
    notices,
    events,
    leaves,
    hasPermission,
  } = useApp();

  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantStaff = users.filter((u) => u.tenant_id === activeTenantId && u.role !== 'STUDENT' && u.role !== 'PARENT');
  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId);
  const tenantAttendance = attendance.filter((a) => a.tenant_id === activeTenantId);
  const tenantFees = fees.filter((f) => f.tenant_id === activeTenantId);
  const tenantNotices = notices.filter((n) => n.tenant_id === activeTenantId);
  const tenantEvents = events.filter((e) => e.tenant_id === activeTenantId);
  const tenantLeaves = leaves.filter((l) => l.tenant_id === activeTenantId);

  const isParent = currentUser?.role === 'PARENT';
  const isStudent = currentUser?.role === 'STUDENT';
  const parentChildren = isParent
    ? tenantStudents.filter((s) => (currentUser.child_ids || []).includes(s.id))
    : [];

  const activeStudent = isStudent
    ? tenantStudents.find((s) => s.id === currentUser.student_id) || tenantStudents[0]
    : isParent
    ? parentChildren.find((c) => c.id === selectedChildId) || parentChildren[0]
    : null;

  const totalCollected = tenantFees.reduce((sum, f) => sum + Number(f.paid_amount || 0), 0);
  const totalDue = tenantFees.reduce((sum, f) => sum + Math.max(0, Number(f.amount || 0) - Number(f.paid_amount || 0)), 0);
  const presentCount = tenantAttendance.filter((a) => a.status_code === 'PRESENT').length;

  const shortcuts = [
    hasPermission('students', 'view') && { id: 'students', title: 'Admissions & Students', desc: 'Student directory, roll numbers & profiles', icon: GraduationCap },
    hasPermission('attendance', 'view') && { id: 'attendance', title: 'Attendance', desc: 'Daily attendance & WhatsApp alerts', icon: CheckSquare },
    hasPermission('fees', 'view') && { id: 'fees', title: 'Fees', desc: 'Fee invoices, collections & dues', icon: CreditCard },
    hasPermission('master_classes', 'view') && { id: 'master_classes', title: `Master: ${activeInstitution?.program_label || 'Classes'}`, desc: 'Classes, multi-sections & capacity', icon: BookOpen },
    hasPermission('master_roles', 'view') && { id: 'master_roles', title: 'Master: Roles', desc: 'Role permissions matrix', icon: ShieldCheck },
    hasPermission('master_statuses', 'view') && { id: 'master_statuses', title: 'Master: Statuses', desc: 'Custom dropdown statuses', icon: Sliders },
    hasPermission('timetable', 'view') && { id: 'timetable', title: 'Timetable', desc: 'Weekly schedule & rooms', icon: Calendar },
    hasPermission('exams', 'view') && { id: 'exams', title: 'Examinations', desc: 'Date sheet, marks & report cards', icon: Award },
    hasPermission('library', 'view') && { id: 'library', title: 'Library', desc: 'Book catalog & issue register', icon: BookMarked },
    hasPermission('transport', 'view') && { id: 'transport', title: 'Student Bus', desc: 'Bus routes & student passes', icon: Bus },
    hasPermission('sports', 'view') && { id: 'sports', title: 'Sports & Clubs', desc: 'Teams, coaches & medals', icon: Trophy },
    hasPermission('leaves', 'view') && { id: 'leaves', title: 'Leave Requests', desc: 'Student & staff leave approvals', icon: PlaneTakeoff },
  ].filter(Boolean);

  return (
    <div className="modern-dashboard-layout">
      <div className="dashboard-kpi-section">
        <div className="kpi-section-header">
          <div>
            <div className="kpi-heading">{activeInstitution?.name || 'Institution Overview'}</div>
            <div className="kpi-subheading">
              {activeInstitution?.institution_type} Workspace • {activeInstitution?.city}, {activeInstitution?.state}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isParent && parentChildren.length > 0 && (
              <div style={{ minWidth: 230 }}>
                <SearchableSelect
                  options={parentChildren.map((c) => ({
                    value: c.id,
                    label: `${c.full_name} (${c.roll_no})`,
                  }))}
                  value={activeStudent?.id || ''}
                  onChange={setSelectedChildId}
                />
              </div>
            )}
            <span className="kpi-live-pill">
              <span className="live-pulsing-dot" />
              {activeInstitution?.code || 'ACTIVE'}
            </span>
          </div>
        </div>

        {!isParent && !isStudent ? (
          <div className="modern-kpi-grid">
            <div className="modern-kpi-card" onClick={() => hasPermission('students', 'view') && onNavigateTab('students')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Enrolled Students</span>
                <span className="kpi-trend-pill positive">Active</span>
              </div>
              <div className="kpi-value-text">{tenantStudents.length}</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">
                  Across {tenantPrograms.length} {activeInstitution?.program_label || 'Classes'}
                </span>
              </div>
            </div>

            <div className="modern-kpi-card" onClick={() => hasPermission('users', 'view') && onNavigateTab('users')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Faculty &amp; Staff</span>
                <span className="kpi-trend-pill neutral">{tenantLeaves.filter((l) => l.status_code === 'PENDING').length} Leaves</span>
              </div>
              <div className="kpi-value-text">{tenantStaff.length}</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">Active staff accounts</span>
              </div>
            </div>

            <div className="modern-kpi-card" onClick={() => hasPermission('attendance', 'view') && onNavigateTab('attendance')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Attendance Logs</span>
                <span className="kpi-trend-pill positive">Today</span>
              </div>
              <div className="kpi-value-text">{presentCount} / {tenantAttendance.length}</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">Present out of recorded logs</span>
              </div>
            </div>

            <div className="modern-kpi-card" onClick={() => hasPermission('fees', 'view') && onNavigateTab('fees')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Fee Collection</span>
                <span className="kpi-trend-pill warning">₹{totalDue.toLocaleString('en-IN')} Due</span>
              </div>
              <div className="kpi-value-text">₹{totalCollected.toLocaleString('en-IN')}</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">{tenantFees.length} total invoices</span>
              </div>
            </div>
          </div>
        ) : (
          activeStudent && (
            <div className="modern-kpi-grid">
              <div className="modern-kpi-card">
                <div className="kpi-card-top">
                  <span className="kpi-title-text">Student Profile</span>
                  <StatusBadge moduleKey="STUDENT" statusCode={activeStudent.status_code} />
                </div>
                <div className="kpi-value-text" style={{ fontSize: 20 }}>{activeStudent.full_name}</div>
                <div className="kpi-card-bottom">
                  <span className="kpi-bottom-desc">Roll {activeStudent.roll_no} • {activeStudent.admission_no}</span>
                </div>
              </div>

              <div className="modern-kpi-card" onClick={() => onNavigateTab('attendance')}>
                <div className="kpi-card-top">
                  <span className="kpi-title-text">Attendance</span>
                  <span className="kpi-trend-pill positive">Tracked</span>
                </div>
                <div className="kpi-value-text">
                  {tenantAttendance.filter((a) => a.student_id === activeStudent.id && a.status_code === 'PRESENT').length} /{' '}
                  {tenantAttendance.filter((a) => a.student_id === activeStudent.id).length || 1}
                </div>
                <div className="kpi-card-bottom"><span className="kpi-bottom-desc">View daily log</span></div>
              </div>

              <div className="modern-kpi-card" onClick={() => onNavigateTab('fees')}>
                <div className="kpi-card-top">
                  <span className="kpi-title-text">Pending Fee Balance</span>
                  <span className="kpi-trend-pill warning">Invoices</span>
                </div>
                <div className="kpi-value-text">
                  ₹
                  {tenantFees
                    .filter((f) => f.student_id === activeStudent.id)
                    .reduce((acc, f) => acc + Math.max(0, f.amount - f.paid_amount), 0)
                    .toLocaleString('en-IN')}
                </div>
                <div className="kpi-card-bottom"><span className="kpi-bottom-desc">Click to view or pay</span></div>
              </div>

              <div className="modern-kpi-card" onClick={() => onNavigateTab('notices')}>
                <div className="kpi-card-top">
                  <span className="kpi-title-text">Notices</span>
                  <Bell size={16} color="#0284c7" />
                </div>
                <div className="kpi-value-text">{tenantNotices.length}</div>
                <div className="kpi-card-bottom"><span className="kpi-bottom-desc">WhatsApp &amp; in-app updates</span></div>
              </div>
            </div>
          )
        )}
      </div>

      {/* Notices & Events Snapshot */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <div className="erp-card" style={{ marginBottom: 0 }}>
          <div className="erp-card-header">
            <h3 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bell size={16} color="#0284c7" /> Recent Notices
            </h3>
            {hasPermission('notices', 'view') && (
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => onNavigateTab('notices')}>
                View All
              </button>
            )}
          </div>
          {tenantNotices.length === 0 ? (
            <div className="erp-empty-cell">No notices published.</div>
          ) : (
            tenantNotices.slice(0, 3).map((n) => (
              <div key={n.id} style={{ padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: 8, marginBottom: 8, background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: 13 }}>{n.title}</strong>
                  <span className="erp-status-pill pill-teal"><MessageSquare size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />{n.channel}</span>
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>{n.message}</div>
              </div>
            ))
          )}
        </div>

        <div className="erp-card" style={{ marginBottom: 0 }}>
          <div className="erp-card-header">
            <h3 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CalendarDays size={16} color="#0284c7" /> Upcoming Events &amp; Holidays
            </h3>
            {hasPermission('events', 'view') && (
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => onNavigateTab('events')}>
                Calendar
              </button>
            )}
          </div>
          {tenantEvents.length === 0 ? (
            <div className="erp-empty-cell">No upcoming events.</div>
          ) : (
            tenantEvents.slice(0, 3).map((ev) => (
              <div key={ev.id} style={{ padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{ev.title}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{ev.description}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="erp-status-pill pill-blue">{ev.event_type}</span>
                  <div style={{ fontSize: 11.5, fontWeight: 600, marginTop: 4 }}>{ev.date}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {!isParent && !isStudent && shortcuts.length > 0 && (
        <div className="dashboard-kpi-section">
          <div className="kpi-section-header">
            <div className="kpi-heading" style={{ fontSize: 16 }}>Quick Module Shortcuts</div>
          </div>
          <div className="modern-shortcuts-grid">
            {shortcuts.map((sc) => {
              const Icon = sc.icon;
              return (
                <div key={sc.id} className="modern-shortcut-card" onClick={() => onNavigateTab(sc.id)}>
                  <div className="shortcut-icon-circle"><Icon size={20} /></div>
                  <div>
                    <div className="shortcut-card-title">{sc.title}</div>
                    <div className="shortcut-card-desc">{sc.desc}</div>
                  </div>
                  <div className="shortcut-action-link">Open →</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
