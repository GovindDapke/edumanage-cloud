import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Cake,
  CalendarDays,
  CheckSquare,
  CreditCard,
  Download,
  GraduationCap,
  MessageSquare,
  Receipt,
  Star,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BarChartCard, DonutChartCard } from '../components/common/DashboardCharts';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { t } from '../utils/i18n';
import { showSuccess } from '../utils/swal';

export default function DashboardModule({ selectedChildId, setSelectedChildId, onNavigateTab }) {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    students,
    users,
    programs,
    divisions,
    subjects,
    attendance,
    fees,
    feeReceipts,
    examMarks,
    libraryIssues,
    notices,
    events,
    leaves,
    teacherRatings,
    admissionInquiries,
    homework,
    attPopupDismissed,
    setAttPopupDismissed,
    language,
    hasPermission,
  } = useApp();

  const [birthdayWish, setBirthdayWish] = useState('Wishing you a joyful birthday and a brilliant academic year ahead!');

  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantStaff = users.filter((u) => u.tenant_id === activeTenantId && u.role !== 'STUDENT' && u.role !== 'PARENT');
  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantDivisions = divisions.filter((d) => d.tenant_id === activeTenantId && d.is_active);
  const tenantAttendance = attendance.filter((a) => a.tenant_id === activeTenantId);
  const tenantFees = fees.filter((f) => f.tenant_id === activeTenantId);
  const tenantReceipts = feeReceipts.filter((r) => r.tenant_id === activeTenantId);
  const tenantNotices = notices.filter((n) => n.tenant_id === activeTenantId);
  const tenantEvents = events.filter((e) => e.tenant_id === activeTenantId);
  const tenantLeaves = leaves.filter((l) => l.tenant_id === activeTenantId);
  const tenantLibOverdue = libraryIssues.filter((i) => i.tenant_id === activeTenantId && i.status_code === 'OVERDUE');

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

  const totalBilled = tenantFees.reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const totalCollected = tenantFees.reduce((sum, f) => sum + Number(f.paid_amount || 0), 0);
  const totalDue = Math.max(0, totalBilled - totalCollected);
  const collectionPct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  const presentCount = tenantAttendance.filter((a) => a.status_code === 'PRESENT').length;
  const absentCount = tenantAttendance.filter((a) => a.status_code === 'ABSENT').length;
  const lateOtherCount = Math.max(0, tenantAttendance.length - presentCount - absentCount);
  const attendancePct = tenantAttendance.length > 0 ? Math.round((presentCount / tenantAttendance.length) * 100) : 100;

  const pendingLeaves = tenantLeaves.filter((l) => l.status_code === 'PENDING');
  const pendingFeeInvoices = tenantFees.filter((f) => Number(f.amount || 0) > Number(f.paid_amount || 0));

  // Top 3 Academic Toppers
  const topperList = tenantStudents
    .map((s) => {
      const sMarks = examMarks.filter((m) => m.tenant_id === activeTenantId && m.student_id === s.id);
      const obt = sMarks.reduce((a, m) => a + Number(m.marks_obtained || 0), 0);
      const maxM = sMarks.reduce((a, m) => a + Number(m.max_marks || 0), 0);
      const pct = maxM > 0 ? Math.round((obt / maxM) * 100) : 0;
      return { ...s, avgPct: pct, evalCount: sMarks.length };
    })
    .filter((s) => s.evalCount > 0)
    .sort((a, b) => b.avgPct - a.avgPct)
    .slice(0, 3);

  // Top Rated Teacher from Campus Ratings
  const ratingMap = {};
  (teacherRatings || [])
    .filter((r) => r.tenant_id === activeTenantId)
    .forEach((r) => {
      if (!ratingMap[r.teacher_id]) ratingMap[r.teacher_id] = { name: r.teacher_name, total: 0, count: 0 };
      ratingMap[r.teacher_id].total += Number(r.rating || 0);
      ratingMap[r.teacher_id].count += 1;
    });
  const topTeacher = Object.values(ratingMap)
    .map((t) => ({ ...t, avg: t.count > 0 ? (t.total / t.count).toFixed(1) : '5.0' }))
    .sort((a, b) => Number(b.avg) - Number(a.avg))[0] || null;

  // Birthdays (today's MM-DD or featured student birthday)
  const todayMd = new Date().toISOString().slice(5, 10);
  const birthdayMatches = tenantStudents.filter((s) => (s.dob || '').slice(5, 10) === todayMd);
  const featuredBirthdayStudent = birthdayMatches[0] || tenantStudents[0] || null;
  const inquiryCount = (admissionInquiries || []).filter((i) => i.tenant_id === activeTenantId).length;
  const homeworkCount = (homework || []).filter((h) => h.tenant_id === activeTenantId).length;

  // Chart 1: Fee Collection vs Pending by Fee Head
  const feeHeadMap = new Map();
  tenantFees.forEach((f) => {
    const key = f.fee_head || 'Fee Head';
    const prev = feeHeadMap.get(key) || { label: key, primary: 0, secondary: 0 };
    prev.primary += Number(f.paid_amount || 0);
    prev.secondary += Math.max(0, Number(f.amount || 0) - Number(f.paid_amount || 0));
    feeHeadMap.set(key, prev);
  });
  const feeChartData = Array.from(feeHeadMap.values()).slice(0, 6);

  // Chart 2: Class / Course Enrollment vs Capacity
  const classChartData = tenantPrograms.slice(0, 7).map((p) => {
    const enrolled = tenantStudents.filter((s) => s.program_id === p.id).length;
    const cap = tenantDivisions
      .filter((d) => d.program_id === p.id)
      .reduce((acc, d) => acc + Number(d.capacity || 0), 0);
    return {
      label: p.name,
      primary: enrolled,
      secondary: Math.max(0, cap - enrolled),
      primaryLabel: `${enrolled}`,
      secondaryLabel: cap > 0 ? `${cap}` : '',
    };
  });

  // Student / Parent specific analytics
  const stuAttendance = activeStudent
    ? tenantAttendance.filter((a) => a.student_id === activeStudent.id)
    : [];
  const stuPresent = stuAttendance.filter((a) => a.status_code === 'PRESENT').length;
  const stuAbsent = stuAttendance.filter((a) => a.status_code === 'ABSENT').length;
  const stuOther = Math.max(0, stuAttendance.length - stuPresent - stuAbsent);
  const stuAttPct = stuAttendance.length > 0 ? Math.round((stuPresent / stuAttendance.length) * 100) : 100;

  const stuMarks = activeStudent
    ? examMarks.filter((m) => m.tenant_id === activeTenantId && m.student_id === activeStudent.id)
    : [];
  const stuAvgPct =
    stuMarks.length > 0
      ? Math.round(
          (stuMarks.reduce((acc, m) => acc + Number(m.marks_obtained || 0), 0) /
            Math.max(1, stuMarks.reduce((acc, m) => acc + Number(m.max_marks || 100), 0))) *
            100
        )
      : 0;
  const stuMarksChartData = stuMarks.map((m) => ({
    label: subjects.find((s) => s.id === m.subject_id)?.name || m.subject_id,
    primary: Number(m.marks_obtained || 0),
    secondary: Math.max(0, Number(m.max_marks || 100) - Number(m.marks_obtained || 0)),
    primaryLabel: `${m.marks_obtained}`,
    secondaryLabel: `${m.max_marks}`,
  }));

  const stuPendingFee = activeStudent
    ? tenantFees
        .filter((f) => f.student_id === activeStudent.id)
        .reduce((acc, f) => acc + Math.max(0, Number(f.amount || 0) - Number(f.paid_amount || 0)), 0)
    : 0;

  const rankedStudents = tenantStudents
    .map((s) => {
      const m = examMarks.filter((x) => x.tenant_id === activeTenantId && x.student_id === s.id);
      const obt = m.reduce((a, r) => a + Number(r.marks_obtained || 0), 0);
      const mx = m.reduce((a, r) => a + Number(r.max_marks || 0), 0);
      return { id: s.id, pct: mx > 0 ? (obt / mx) * 100 : -1 };
    })
    .sort((a, b) => b.pct - a.pct);
  const activeStudentRank = activeStudent ? Math.max(1, rankedStudents.findIndex((r) => r.id === activeStudent.id) + 1) : 1;

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayMarkedCount = tenantAttendance.filter((a) => a.date === todayIso).length;

  const handleDownloadRegister = () => {
    exportToExcel({
      filename: `${activeInstitution?.code || activeTenantId}_Manual_Register_${todayIso}.xlsx`,
      sheetName: 'School_Register',
      columns: [
        { header: 'Admission No', key: 'admission_no' },
        { header: 'Roll No', key: 'roll_no' },
        { header: 'Student Name', key: 'full_name' },
        { header: 'Class', get: (s) => programs.find((p) => p.id === s.program_id)?.name || '-' },
        { header: 'Section', get: (s) => divisions.find((d) => d.id === s.division_id)?.name || '-' },
        { header: 'Parent', key: 'parent_name' },
        { header: 'Phone', key: 'parent_phone' },
        { header: 'APAAR ID', key: 'apaar_id' },
        { header: 'Status', key: 'status_code' },
      ],
      rows: tenantStudents,
    });
    showSuccess('School Register Exported', `Downloaded ${tenantStudents.length} digital register entries.`);
  };

  return (
    <div className="modern-dashboard-layout">
      {!attPopupDismissed && !isParent && !isStudent && hasPermission('attendance', 'create') && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 12,
            background: 'linear-gradient(90deg, #eff6ff 0%, #f0f9ff 100%)',
            border: '1.5px solid #38bdf8',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} color="#0284c7" />
            <div>
              <strong style={{ fontSize: 13.5, color: '#0f172a' }}>Daily Attendance Alert ({todayIso})</strong>
              <div style={{ fontSize: 12, color: '#475569' }}>
                {todayMarkedCount > 0
                  ? `${todayMarkedCount} student attendance record(s) logged today.`
                  : 'Today’s class roll-call attendance is pending. Mark attendance now to notify absent parents.'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => onNavigateTab('attendance')}>
              Mark Attendance Now
            </button>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setAttPopupDismissed(true)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="dashboard-kpi-section">
        <div className="kpi-section-header">
          <div>
            <div className="kpi-heading">{activeInstitution?.name || t(language, 'Overview')}</div>
            <div className="kpi-subheading">
              {activeInstitution?.institution_type} Workspace • {activeInstitution?.city}, {activeInstitution?.state}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {!isParent && !isStudent && (
              <>
                <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={handleDownloadRegister}>
                  <Download size={14} /> Register Excel
                </button>
                {hasPermission('attendance', 'create') && (
                  <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => onNavigateTab('attendance')}>
                    <CheckSquare size={14} /> Mark Attendance
                  </button>
                )}
                {hasPermission('fees', 'create') && (
                  <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => onNavigateTab('fees')}>
                    <CreditCard size={14} /> Collect Fee
                  </button>
                )}
                {hasPermission('students', 'create') && (
                  <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => onNavigateTab('students')}>
                    <GraduationCap size={14} /> Students
                  </button>
                )}
              </>
            )}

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
                  Across {tenantPrograms.length} {activeInstitution?.program_label || 'Classes'} • {tenantDivisions.length} {activeInstitution?.division_label || 'Sections'}
                </span>
              </div>
            </div>

            <div className="modern-kpi-card" onClick={() => hasPermission('attendance', 'view') && onNavigateTab('attendance')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Attendance Rate</span>
                <span className="kpi-trend-pill positive">{presentCount}/{tenantAttendance.length} Present</span>
              </div>
              <div className="kpi-value-text">{attendancePct}%</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">{absentCount} absent • WhatsApp tracked</span>
              </div>
            </div>

            <div className="modern-kpi-card" onClick={() => hasPermission('fees', 'view') && onNavigateTab('fees')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Fee Collection</span>
                <span className="kpi-trend-pill warning">₹{totalDue.toLocaleString('en-IN')} Due</span>
              </div>
              <div className="kpi-value-text">₹{totalCollected.toLocaleString('en-IN')}</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">{collectionPct}% collected • {tenantReceipts.length} receipts</span>
              </div>
            </div>

            <div className="modern-kpi-card" onClick={() => hasPermission('leaves', 'view') && onNavigateTab('leaves')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Staff &amp; Pending Actions</span>
                <span className="kpi-trend-pill neutral">{pendingLeaves.length} Leaves</span>
              </div>
              <div className="kpi-value-text">{tenantStaff.length} Staff</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">{pendingFeeInvoices.length} unpaid invoices • {tenantLibOverdue.length} overdue books</span>
              </div>
            </div>
          </div>
        ) : (
          activeStudent && (
            <div className="modern-kpi-grid">
              <div className="modern-kpi-card" onClick={() => onNavigateTab('students')}>
                <div className="kpi-card-top">
                  <span className="kpi-title-text">Academic Enrollment</span>
                  <StatusBadge moduleKey="STUDENT" statusCode={activeStudent.status_code} />
                </div>
                <div className="kpi-value-text" style={{ fontSize: 19 }}>
                  {programs.find((p) => p.id === activeStudent.program_id)?.name || 'Enrolled'}
                </div>
                <div className="kpi-card-bottom">
                  <span className="kpi-bottom-desc">
                    {divisions.find((d) => d.id === activeStudent.division_id)?.name || '-'} • Roll {activeStudent.roll_no}
                  </span>
                </div>
              </div>

              <div className="modern-kpi-card" onClick={() => onNavigateTab('attendance')}>
                <div className="kpi-card-top">
                  <span className="kpi-title-text">Attendance Rate</span>
                  <span className="kpi-trend-pill positive">{stuPresent}/{stuAttendance.length || 1} Days</span>
                </div>
                <div className="kpi-value-text">{stuAttPct}%</div>
                <div className="kpi-card-bottom"><span className="kpi-bottom-desc">Click to inspect daily attendance</span></div>
              </div>

              <div className="modern-kpi-card" onClick={() => onNavigateTab('fees')}>
                <div className="kpi-card-top">
                  <span className="kpi-title-text">Pending Fee Balance</span>
                  <span className="kpi-trend-pill warning">Invoices</span>
                </div>
                <div className="kpi-value-text">₹{stuPendingFee.toLocaleString('en-IN')}</div>
                <div className="kpi-card-bottom"><span className="kpi-bottom-desc">Click for invoices &amp; fee receipts</span></div>
              </div>

              <div className="modern-kpi-card" onClick={() => onNavigateTab('exams')}>
                <div className="kpi-card-top">
                  <span className="kpi-title-text">Exam Average &amp; Class Rank</span>
                  <span className="kpi-trend-pill positive">Rank #{activeStudentRank}</span>
                </div>
                <div className="kpi-value-text">{stuAvgPct}%</div>
                <div className="kpi-card-bottom"><span className="kpi-bottom-desc">{stuMarks.length} evaluated subjects • Top of section</span></div>
              </div>
            </div>
          )
        )}
      </div>

      {/* Live Visual Charts */}
      {!isParent && !isStudent ? (
        <>
          <div className="dash-charts-grid">
            <BarChartCard
              title="Fee Collection vs Pending Dues"
              subtitle="Live collection breakdown across active fee heads"
              badge={`${collectionPct}% Collected`}
              data={feeChartData}
              primaryColor="#0284c7"
              secondaryColor="#f59e0b"
              primaryLegend="Collected (₹)"
              secondaryLegend="Pending Due (₹)"
              valuePrefix="₹"
            />
            <DonutChartCard
              title="Attendance Status Breakdown"
              subtitle={`Total ${tenantAttendance.length} attendance records logged`}
              centerValue={`${attendancePct}%`}
              centerLabel="Present Rate"
              segments={[
                { label: 'Present', value: presentCount, color: '#10b981' },
                { label: 'Absent', value: absentCount, color: '#ef4444' },
                { label: 'Late', value: lateOtherCount, color: '#f59e0b' },
              ]}
            />
          </div>

          <div className="dash-charts-grid">
            <BarChartCard
              title={`${activeInstitution?.program_label || 'Class'} Strength vs Open Seats`}
              subtitle={`Student enrollment across ${tenantPrograms.length} ${activeInstitution?.program_label || 'Classes'}`}
              badge={`${tenantStudents.length} Students`}
              data={classChartData}
              primaryColor="#0ea5e9"
              secondaryColor="#cbd5e1"
              primaryLegend="Enrolled Students"
              secondaryLegend="Available Capacity"
            />

            <div className="erp-card dash-chart-card">
              <div className="erp-card-header" style={{ marginBottom: 12 }}>
                <div>
                  <h3 className="erp-card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <AlertTriangle size={16} color="#f59e0b" /> Pending Action Queue &amp; Recent Receipts
                  </h3>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    Real-time items requiring attention
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {hasPermission('leaves', 'view') && (
                  <div
                    onClick={() => onNavigateTab('leaves')}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', cursor: 'pointer' }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#92400e' }}>Pending Leave Approvals</span>
                    <span className="erp-badge badge-amber">{pendingLeaves.length} Pending →</span>
                  </div>
                )}

                {hasPermission('fees', 'view') && (
                  <div
                    onClick={() => onNavigateTab('fees')}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 8, background: '#f0f9ff', border: '1px solid #bae6fd', cursor: 'pointer' }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#0369a1' }}>Invoices Awaiting Payment</span>
                    <span className="erp-badge badge-blue">{pendingFeeInvoices.length} Invoices (₹{totalDue.toLocaleString('en-IN')}) →</span>
                  </div>
                )}

                {hasPermission('library', 'view') && (
                  <div
                    onClick={() => onNavigateTab('library')}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', cursor: 'pointer' }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#991b1b' }}>Overdue Library Books</span>
                    <span className="erp-badge badge-red">{tenantLibOverdue.length} Overdue →</span>
                  </div>
                )}
              </div>

              {tenantReceipts.length > 0 && (
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Receipt size={13} color="#0284c7" /> Latest Fee Receipts
                  </div>
                  {tenantReceipts.slice(0, 2).map((rcp) => {
                    const stu = tenantStudents.find((s) => s.id === rcp.student_id);
                    return (
                      <div key={rcp.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '4px 0' }}>
                        <span><strong>{rcp.receipt_no}</strong> • {stu?.full_name || rcp.student_id}</span>
                        <strong style={{ color: '#059669' }}>₹{Number(rcp.amount_paid || 0).toLocaleString('en-IN')}</strong>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        activeStudent && (
          <div className="dash-charts-grid">
            <BarChartCard
              title="Subject-Wise Exam Performance"
              subtitle="Marks obtained vs maximum marks by subject"
              badge={`Avg ${stuAvgPct}%`}
              data={stuMarksChartData}
              primaryColor="#0284c7"
              secondaryColor="#e2e8f0"
              primaryLegend="Marks Scored"
              secondaryLegend="Gap to Max"
            />
            <DonutChartCard
              title="Attendance Summary"
              subtitle={`Based on ${stuAttendance.length} recorded attendance day(s)`}
              centerValue={`${stuAttPct}%`}
              centerLabel="Present"
              segments={[
                { label: 'Present', value: stuPresent, color: '#10b981' },
                { label: 'Absent', value: stuAbsent, color: '#ef4444' },
                { label: 'Late', value: stuOther, color: '#f59e0b' },
              ]}
            />
          </div>
        )
      )}

      {/* Academic Toppers, Top Teacher & Birthday Celebrations */}
      <div className="dash-charts-grid" style={{ marginBottom: 18 }}>
        <div className="erp-card" style={{ marginBottom: 0 }}>
          <div className="erp-card-header">
            <h3 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy size={16} color="#f59e0b" /> Academic Toppers Showcase
            </h3>
            {hasPermission('exams', 'view') && (
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => onNavigateTab('exams')}>
                Report Cards
              </button>
            )}
          </div>
          {topperList.length === 0 ? (
            <p className="erp-empty-cell">No evaluated exam records yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {topperList.map((stu, idx) => (
                <div key={stu.id} style={{ padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>#{idx + 1} {stu.full_name}</strong>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {programs.find((p) => p.id === stu.program_id)?.name || 'Class'} • {stu.evalCount} evaluations
                    </div>
                  </div>
                  <span className="erp-status-pill pill-green">{stu.avgPct}% Avg</span>
                </div>
              ))}
            </div>
          )}

          {topTeacher && (
            <div style={{ marginTop: 12, padding: 10, borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#b45309' }}>TOP RATED EDUCATOR</div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{topTeacher.name}</div>
              </div>
              <span className="erp-status-pill pill-amber">
                <Star size={12} fill="#f59e0b" color="#f59e0b" style={{ marginRight: 4 }} /> {topTeacher.avg} / 5 ({topTeacher.count})
              </span>
            </div>
          )}
        </div>

        <div className="erp-card" style={{ marginBottom: 0 }}>
          <div className="erp-card-header">
            <h3 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Cake size={16} color="#ec4899" /> Campus Birthdays &amp; Highlights
            </h3>
            {hasPermission('front_desk', 'view') && (
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => onNavigateTab('front_desk')}>
                Inquiries ({inquiryCount})
              </button>
            )}
          </div>

          {featuredBirthdayStudent && (
            <div style={{ padding: 12, borderRadius: 10, background: 'linear-gradient(135deg, #fdf2f8 0%, #eff6ff 100%)', border: '1px solid #fbcfe8', marginBottom: 12 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#be185d', marginBottom: 4 }}>
                {birthdayMatches.length > 0 ? "TODAY'S BIRTHDAY" : 'FEATURED STUDENT WISH'}
              </div>
              <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a', marginBottom: 6 }}>
                {featuredBirthdayStudent.full_name} ({programs.find((p) => p.id === featuredBirthdayStudent.program_id)?.name || 'Student'})
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="erp-form-input"
                  style={{ flex: 1, fontSize: 12 }}
                  value={birthdayWish}
                  onChange={(e) => setBirthdayWish(e.target.value)}
                />
                <button
                  type="button"
                  className="erp-btn-primary erp-btn-sm"
                  onClick={() => showSuccess('Birthday Wish Dispatched', `Sent to ${featuredBirthdayStudent.full_name}: "${birthdayWish}"`)}
                >
                  Send Wish
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            <div style={{ padding: 10, borderRadius: 10, border: '1px solid #e2e8f0', cursor: 'pointer' }} onClick={() => hasPermission('homework', 'view') && onNavigateTab('homework')}>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>Active Homework</div>
              <div style={{ fontWeight: 800, fontSize: 17, color: '#0284c7' }}>{homeworkCount} Tasks</div>
            </div>
            <div style={{ padding: 10, borderRadius: 10, border: '1px solid #e2e8f0', cursor: 'pointer' }} onClick={() => hasPermission('front_desk', 'view') && onNavigateTab('front_desk')}>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>Admission Inquiries</div>
              <div style={{ fontWeight: 800, fontSize: 17, color: '#7c3aed' }}>{inquiryCount} Leads</div>
            </div>
          </div>
        </div>
      </div>

      {/* Notices & Events Snapshot */}
      <div className="dash-charts-grid">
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
              <CalendarDays size={16} color="#0284c7" /> Upcoming Events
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
    </div>
  );
}
