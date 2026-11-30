import React from 'react';
import { BarChart3, Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatusBadge from '../components/common/StatusBadge';
import { showToast } from '../utils/swal';

export default function ReportsModule() {
  const { activeTenantId, activeInstitution, students, attendance, fees, examMarks, getModuleStatuses } = useApp();

  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantAttendance = attendance.filter((a) => a.tenant_id === activeTenantId);
  const tenantFees = fees.filter((f) => f.tenant_id === activeTenantId);
  const tenantMarks = examMarks.filter((m) => m.tenant_id === activeTenantId);

  const studentStatusBreakdown = getModuleStatuses(activeTenantId, 'STUDENT', false).map((st) => ({
    ...st,
    count: tenantStudents.filter((s) => s.status_code === st.status_code).length,
  }));

  const feeStatusBreakdown = getModuleStatuses(activeTenantId, 'FEE', false).map((st) => ({
    ...st,
    count: tenantFees.filter((f) => f.status_code === st.status_code).length,
    amount: tenantFees.filter((f) => f.status_code === st.status_code).reduce((acc, f) => acc + Number(f.amount || 0), 0),
  }));

  const exportCsv = () => {
    const header = 'Admission No,Roll No,Name,Parent Phone,Student Status\n';
    const body = tenantStudents
      .map((s) => `"${s.admission_no}","${s.roll_no}","${s.full_name}","${s.parent_phone}","${s.status_code}"`)
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${activeTenantId}_students_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV report downloaded');
  };

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={18} color="#0284c7" />
          Analytics &amp; Master Status Reports — {activeInstitution?.name}
        </h2>
        <button type="button" className="erp-btn-primary" onClick={exportCsv}>
          <Download size={15} /> Export Student CSV
        </button>
      </div>

      <div className="modern-kpi-grid" style={{ marginBottom: 18 }}>
        <div className="modern-kpi-card"><div className="kpi-title-text">Enrolled Students</div><div className="kpi-value-text">{tenantStudents.length}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">Attendance Logs</div><div className="kpi-value-text">{tenantAttendance.length}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">Exam Evaluations</div><div className="kpi-value-text">{tenantMarks.length}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">Total Fee Billed</div><div className="kpi-value-text">₹{tenantFees.reduce((a, f) => a + Number(f.amount || 0), 0).toLocaleString('en-IN')}</div></div>
      </div>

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
            <thead><tr><th>Fee Status (Master)</th><th>Invoices</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
            <tbody>
              {feeStatusBreakdown.map((row) => (
                <tr key={row.id}>
                  <td><StatusBadge moduleKey="FEE" statusCode={row.status_code} /></td>
                  <td>{row.count}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>₹{row.amount.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
