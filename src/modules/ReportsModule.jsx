import React, { useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BarChartCard, DonutChartCard } from '../components/common/DashboardCharts';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { showSuccess } from '../utils/swal';

export default function ReportsModule() {
  const {
    activeTenantId,
    activeInstitution,
    students,
    programs,
    divisions,
    subjects,
    attendance,
    fees,
    feeReceipts,
    examMarks,
    libraryIssues,
    busAllocations,
    getModuleStatuses,
  } = useApp();

  const [reportTab, setReportTab] = useState('overview'); // 'overview' | 'fees' | 'attendance' | 'exams'

  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantAttendance = attendance.filter((a) => a.tenant_id === activeTenantId);
  const tenantFees = fees.filter((f) => f.tenant_id === activeTenantId);
  const tenantReceipts = feeReceipts.filter((r) => r.tenant_id === activeTenantId);
  const tenantMarks = examMarks.filter((m) => m.tenant_id === activeTenantId);
  const tenantOverdueBooks = libraryIssues.filter((i) => i.tenant_id === activeTenantId && i.status_code === 'OVERDUE');
  const tenantBusPasses = busAllocations.filter((b) => b.tenant_id === activeTenantId);

  const getStudent = (id) => tenantStudents.find((s) => s.id === id);
  const getProgramName = (id) => programs.find((p) => p.id === id)?.name || '-';
  const getDivisionName = (id) => divisions.find((d) => d.id === id)?.name || '-';
  const getSubjectName = (id) => subjects.find((s) => s.id === id)?.name || id;

  const studentStatusBreakdown = getModuleStatuses(activeTenantId, 'STUDENT', false).map((st) => ({
    ...st,
    count: tenantStudents.filter((s) => s.status_code === st.status_code).length,
  }));

  const feeStatusBreakdown = getModuleStatuses(activeTenantId, 'FEE', false).map((st) => ({
    ...st,
    count: tenantFees.filter((f) => f.status_code === st.status_code).length,
    amount: tenantFees.filter((f) => f.status_code === st.status_code).reduce((acc, f) => acc + Number(f.amount || 0), 0),
  }));

  const attendancePerStudent = useMemo(() => {
    return tenantStudents.map((stu) => {
      const logs = tenantAttendance.filter((a) => a.student_id === stu.id);
      const present = logs.filter((a) => a.status_code === 'PRESENT').length;
      const pct = logs.length > 0 ? Math.round((present / logs.length) * 100) : 100;
      return { stu, total: logs.length, present, absent: logs.length - present, pct };
    });
  }, [tenantStudents, tenantAttendance]);

  const totalBilled = tenantFees.reduce((a, f) => a + Number(f.amount || 0), 0);
  const totalCollected = tenantFees.reduce((a, f) => a + Number(f.paid_amount || 0), 0);
  const totalDue = Math.max(0, totalBilled - totalCollected);

  const exportStudentsExcel = () => {
    const today = new Date().toISOString().slice(0, 10);
    exportToExcel({
      filename: `${activeInstitution?.code || activeTenantId}_Students_Report_${today}.xlsx`,
      sheetName: 'Students',
      columns: [
        { header: 'Admission No', key: 'admission_no' },
        { header: 'Roll No', key: 'roll_no' },
        { header: 'Student Name', key: 'full_name' },
        { header: activeInstitution?.program_label || 'Class', get: (s) => getProgramName(s.program_id) },
        { header: activeInstitution?.division_label || 'Section', get: (s) => getDivisionName(s.division_id) },
        { header: 'Parent', key: 'parent_name' },
        { header: 'Phone', key: 'parent_phone' },
        { header: 'Admission Status', key: 'admission_status' },
        { header: 'Status', key: 'status_code' },
      ],
      rows: tenantStudents,
    });
    showSuccess('Students Report Downloaded');
  };

  const exportFeesExcel = () => {
    const today = new Date().toISOString().slice(0, 10);
    exportToExcel({
      filename: `${activeInstitution?.code || activeTenantId}_Fees_Report_${today}.xlsx`,
      sheetName: 'Fee_Invoices',
      columns: [
        { header: 'Invoice No', key: 'invoice_no' },
        { header: 'Student Name', get: (f) => getStudent(f.student_id)?.full_name || f.student_id },
        { header: 'Admission No', get: (f) => getStudent(f.student_id)?.admission_no || '' },
        { header: 'Fee Head', key: 'fee_head' },
        { header: 'Due Date', key: 'due_date' },
        { header: 'Total Amount', key: 'amount' },
        { header: 'Paid Amount', key: 'paid_amount' },
        { header: 'Pending Balance', get: (f) => Math.max(0, Number(f.amount || 0) - Number(f.paid_amount || 0)) },
        { header: 'Payment Mode', key: 'payment_mode' },
        { header: 'Status', key: 'status_code' },
      ],
      rows: tenantFees,
    });
    showSuccess('Fee Dues Report Downloaded');
  };

  const exportAttendanceExcel = () => {
    const today = new Date().toISOString().slice(0, 10);
    exportToExcel({
      filename: `${activeInstitution?.code || activeTenantId}_Attendance_Summary_${today}.xlsx`,
      sheetName: 'Attendance_Summary',
      columns: [
        { header: 'Admission No', get: (r) => r.stu.admission_no },
        { header: 'Roll No', get: (r) => r.stu.roll_no },
        { header: 'Student Name', get: (r) => r.stu.full_name },
        { header: activeInstitution?.program_label || 'Class', get: (r) => getProgramName(r.stu.program_id) },
        { header: 'Total Days', key: 'total' },
        { header: 'Present Days', key: 'present' },
        { header: 'Absent / Other', key: 'absent' },
        { header: 'Attendance %', get: (r) => `${r.pct}%` },
      ],
      rows: attendancePerStudent,
    });
    showSuccess('Attendance Summary Downloaded');
  };

  const exportMarksExcel = () => {
    const today = new Date().toISOString().slice(0, 10);
    exportToExcel({
      filename: `${activeInstitution?.code || activeTenantId}_Exam_Marks_${today}.xlsx`,
      sheetName: 'Exam_Marks',
      columns: [
        { header: 'Exam Name', key: 'exam_name' },
        { header: 'Student Name', get: (m) => getStudent(m.student_id)?.full_name || m.student_id },
        { header: 'Subject', get: (m) => getSubjectName(m.subject_id) },
        { header: 'Marks Obtained', key: 'marks_obtained' },
        { header: 'Max Marks', key: 'max_marks' },
        { header: 'Grade', key: 'grade' },
        { header: 'Status', key: 'status_code' },
      ],
      rows: tenantMarks,
    });
    showSuccess('Exam Marks Report Downloaded');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="erp-card" style={{ marginBottom: 0 }}>
        <div className="erp-card-header">
          <div>
            <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={18} color="#0284c7" />
              Analytics &amp; Excel Export Center — {activeInstitution?.name}
            </h2>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              Download live Excel (.xlsx) reports across Students, Attendance, Finance, and Examinations
            </div>
          </div>
          <div className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={exportStudentsExcel}>
              <FileSpreadsheet size={14} /> Students Excel
            </button>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={exportAttendanceExcel}>
              <FileSpreadsheet size={14} /> Attendance Excel
            </button>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={exportFeesExcel}>
              <FileSpreadsheet size={14} /> Fees Excel
            </button>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={exportMarksExcel}>
              <FileSpreadsheet size={14} /> Marks Excel
            </button>
            <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print
            </button>
          </div>
        </div>

        <div className="erp-tabs no-print">
          <button type="button" className={`erp-tab-btn ${reportTab === 'overview' ? 'active' : ''}`} onClick={() => setReportTab('overview')}>
            Overview &amp; Status Tables
          </button>
          <button type="button" className={`erp-tab-btn ${reportTab === 'fees' ? 'active' : ''}`} onClick={() => setReportTab('fees')}>
            Fee Collection &amp; Pending Dues ({tenantFees.length})
          </button>
          <button type="button" className={`erp-tab-btn ${reportTab === 'attendance' ? 'active' : ''}`} onClick={() => setReportTab('attendance')}>
            Student Attendance % ({attendancePerStudent.length})
          </button>
          <button type="button" className={`erp-tab-btn ${reportTab === 'exams' ? 'active' : ''}`} onClick={() => setReportTab('exams')}>
            Exam Marks &amp; Grades ({tenantMarks.length})
          </button>
        </div>

        <div className="modern-kpi-grid" style={{ marginBottom: 18 }}>
          <div className="modern-kpi-card"><div className="kpi-title-text">Enrolled Students</div><div className="kpi-value-text">{tenantStudents.length}</div></div>
          <div className="modern-kpi-card"><div className="kpi-title-text">Fee Collected / Billed</div><div className="kpi-value-text">₹{totalCollected.toLocaleString('en-IN')}</div><div style={{ fontSize: 11.5, color: '#f59e0b', marginTop: 4 }}>Due: ₹{totalDue.toLocaleString('en-IN')} • {tenantReceipts.length} Receipts</div></div>
          <div className="modern-kpi-card"><div className="kpi-title-text">Attendance Logs</div><div className="kpi-value-text">{tenantAttendance.length}</div></div>
          <div className="modern-kpi-card"><div className="kpi-title-text">Campus Services</div><div className="kpi-value-text">{tenantBusPasses.length} Bus</div><div style={{ fontSize: 11.5, color: '#ef4444', marginTop: 4 }}>{tenantOverdueBooks.length} Overdue Library Books</div></div>
        </div>

        {reportTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead><tr><th>Student Status (Master)</th><th style={{ textAlign: 'right' }}>Count</th></tr></thead>
                <tbody>
                  {studentStatusBreakdown.map((row) => (
                    <tr key={row.id}>
                      <td><StatusBadge moduleKey="STUDENT" statusCode={row.status_code} /></td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead><tr><th>Fee Invoice Status (Master)</th><th style={{ textAlign: 'right' }}>Invoices</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
                <tbody>
                  {feeStatusBreakdown.map((row) => (
                    <tr key={row.id}>
                      <td><StatusBadge moduleKey="FEE" statusCode={row.status_code} /></td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{row.count}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#059669' }}>₹{row.amount.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {reportTab === 'fees' && (
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Student</th>
                  <th>Fee Head</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tenantFees.map((f) => {
                  const bal = Math.max(0, Number(f.amount || 0) - Number(f.paid_amount || 0));
                  return (
                    <tr key={f.id}>
                      <td><code>{f.invoice_no}</code></td>
                      <td><strong>{getStudent(f.student_id)?.full_name || f.student_id}</strong></td>
                      <td>{f.fee_head}</td>
                      <td>₹{Number(f.amount || 0).toLocaleString('en-IN')}</td>
                      <td style={{ color: '#059669', fontWeight: 600 }}>₹{Number(f.paid_amount || 0).toLocaleString('en-IN')}</td>
                      <td style={{ color: bal > 0 ? '#ef4444' : '#059669', fontWeight: 700 }}>₹{bal.toLocaleString('en-IN')}</td>
                      <td><StatusBadge moduleKey="FEE" statusCode={f.status_code} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {reportTab === 'attendance' && (
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Roll / Adm No</th>
                  <th>Student</th>
                  <th>Class / Section</th>
                  <th>Total Days</th>
                  <th>Present</th>
                  <th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {attendancePerStudent.map((r) => (
                  <tr key={r.stu.id}>
                    <td><code>{r.stu.admission_no}</code></td>
                    <td><strong>{r.stu.full_name}</strong></td>
                    <td>{getProgramName(r.stu.program_id)} • {getDivisionName(r.stu.division_id)}</td>
                    <td>{r.total}</td>
                    <td>{r.present}</td>
                    <td>
                      <span className={`erp-badge ${r.pct >= 75 ? 'badge-green' : 'badge-red'}`}>
                        {r.pct}% {r.pct < 75 ? '(Low)' : ''}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportTab === 'exams' && (
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Student</th>
                  <th>Subject</th>
                  <th>Score</th>
                  <th>Grade</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tenantMarks.map((m) => (
                  <tr key={m.id}>
                    <td>{m.exam_name}</td>
                    <td><strong>{getStudent(m.student_id)?.full_name || m.student_id}</strong></td>
                    <td>{getSubjectName(m.subject_id)}</td>
                    <td><strong>{m.marks_obtained} / {m.max_marks}</strong></td>
                    <td><span className="erp-badge badge-blue">{m.grade}</span></td>
                    <td><StatusBadge moduleKey="EXAM" statusCode={m.status_code} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {reportTab === 'overview' && (
        <div className="dash-charts-grid">
          <BarChartCard
            title="Fee Billed by Status"
            subtitle="Invoice distribution across fee lifecycle statuses"
            data={feeStatusBreakdown.map((f) => ({ label: f.label, primary: f.amount }))}
            primaryColor="#0284c7"
            primaryLegend="Total Invoice Value (₹)"
            valuePrefix="₹"
          />
          <DonutChartCard
            title="Student Lifecycle Breakdown"
            subtitle={`Across ${tenantStudents.length} student records`}
            centerValue={tenantStudents.length}
            centerLabel="Students"
            segments={studentStatusBreakdown.map((s, idx) => ({
              label: s.label,
              value: s.count,
              color: ['#10b981', '#0284c7', '#f59e0b', '#ef4444', '#8b5cf6'][idx % 5],
            }))}
          />
        </div>
      )}
    </div>
  );
}
