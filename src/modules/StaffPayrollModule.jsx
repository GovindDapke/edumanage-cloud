import React, { useMemo, useState } from 'react';
import { ArrowLeft, Briefcase, CheckCircle2, Cpu, Download, Layers, Lock, Printer, RefreshCw, Save, Trash2, Unlock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { exportToExcel } from '../utils/excel';
import { confirmAction, showSuccess, showToast } from '../utils/swal';

const STAFF_ATT_OPTIONS = [
  { value: 'PRESENT', label: 'Present' },
  { value: 'HALF_DAY', label: 'Half Day' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'ON_LEAVE', label: 'On Leave' },
];

export default function StaffPayrollModule() {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    users,
    staffAttendance,
    setStaffAttendance,
    payroll,
    setPayroll,
    hasPermission,
    logActivity,
  } = useApp();

  const [subTab, setSubTab] = useState('payroll'); // 'payroll' | 'staff_att' | 'biometric'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'ROLLCALL' | 'GENERATE' | 'SLIP'
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('2026-11');
  const [attDate, setAttDate] = useState('2026-12-01');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [machineOnline, setMachineOnline] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState('2026-12-04 08:45 AM');
  const [pendingPunches, setPendingPunches] = useState(3);
  const [deductionRule, setDeductionRule] = useState({
    per_hour_deduction: 200,
    grace_minutes: 15,
    deduction_mode: 'Full Hour',
    max_deduction_limit: 2500,
    salary_release_day: 5,
  });
  const [payrollLocked, setPayrollLocked] = useState(false);

  const [activeSlip, setActiveSlip] = useState(null);
  const [rollCallDraft, setRollCallDraft] = useState({});
  const [genForm, setGenForm] = useState({
    month: '2026-12',
    basic_default: 36000,
    hra_pct: 30,
    allowances_default: 4000,
    deductions_default: 1500,
    working_days: 26,
  });

  const canManage = hasPermission('payroll', 'create') || hasPermission('payroll', 'edit');
  const canDelete = hasPermission('payroll', 'delete');
  const isPrincipalOrAdmin = ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'PRINCIPAL'].includes(currentUser?.role);
  const isAdminView = isPrincipalOrAdmin || canManage;

  const approveAllPayroll = () => {
    setPayroll((prev) =>
      prev.map((p) =>
        p.tenant_id === activeTenantId && (!monthFilter || p.month === monthFilter)
          ? { ...p, approval_status: 'APPROVED', approved_by: currentUser?.name || 'Principal' }
          : p
      )
    );
    logActivity('Payroll', 'Bulk Approved Payroll', `Month ${monthFilter || 'All'}`);
    showSuccess('Payroll Approved', 'All monthly salary slips approved for release.');
  };

  const syncBiometricMachine = () => {
    setMachineOnline(true);
    setPendingPunches(0);
    setLastSyncTime(new Date().toLocaleString('en-IN'));
    logActivity('Biometric Sync', 'Synced Attendance Machine', 'Duplicate check passed & salaries recalculated');
    showSuccess('Biometric Attendance Synced', 'Pending offline punches imported, duplicates skipped, and late deductions recalculated.');
  };

  const tenantStaff = useMemo(
    () => users.filter((u) => u.tenant_id === activeTenantId && !['STUDENT', 'PARENT'].includes(u.role) && u.is_active),
    [users, activeTenantId]
  );

  const getUser = (id) => users.find((u) => u.id === id);

  const filteredPayroll = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payroll
      .filter((p) => p.tenant_id === activeTenantId)
      .filter((p) => !monthFilter || p.month === monthFilter)
      .filter((p) => {
        if (!isAdminView) return p.user_id === currentUser?.id;
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        const staff = getUser(p.user_id);
        return (
          p.slip_no.toLowerCase().includes(q) ||
          (staff?.name || '').toLowerCase().includes(q) ||
          (staff?.designation || '').toLowerCase().includes(q)
        );
      });
  }, [payroll, activeTenantId, monthFilter, isAdminView, currentUser, search, users]);

  const filteredStaffAtt = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffAttendance
      .filter((a) => a.tenant_id === activeTenantId)
      .filter((a) => !attDate || a.date === attDate)
      .filter((a) => {
        if (!q) return true;
        const staff = getUser(a.user_id);
        return (staff?.name || '').toLowerCase().includes(q) || (a.remarks || '').toLowerCase().includes(q);
      });
  }, [staffAttendance, activeTenantId, attDate, search, users]);

  const activeRows = subTab === 'payroll' ? filteredPayroll : filteredStaffAtt;
  const { rows: paginatedRows, safePage } = paginateItems(activeRows, page, pageSize);

  const openRollCall = () => {
    const draft = {};
    tenantStaff.forEach((st) => {
      const existing = staffAttendance.find((a) => a.tenant_id === activeTenantId && a.user_id === st.id && a.date === attDate);
      draft[st.id] = {
        status: existing?.status || 'PRESENT',
        check_in: existing?.check_in || '08:30 AM',
        remarks: existing?.remarks || '',
      };
    });
    setRollCallDraft(draft);
    setViewMode('ROLLCALL');
  };

  const saveRollCall = (e) => {
    e.preventDefault();
    const updatedRecords = tenantStaff.map((st) => {
      const d = rollCallDraft[st.id] || { status: 'PRESENT', check_in: '08:30 AM', remarks: '' };
      return {
        id: `SA-${attDate}-${st.id}`,
        tenant_id: activeTenantId,
        user_id: st.id,
        date: attDate,
        status: d.status,
        check_in: d.check_in,
        remarks: d.remarks,
      };
    });
    setStaffAttendance((prev) => {
      const others = prev.filter((a) => !(a.tenant_id === activeTenantId && a.date === attDate));
      return [...updatedRecords, ...others];
    });
    showSuccess('Staff Attendance Saved', `${updatedRecords.length} staff records saved for ${attDate}.`);
    setViewMode('LIST');
  };

  const handleGeneratePayroll = (e) => {
    e.preventDefault();
    let added = 0;
    const created = [];
    tenantStaff.forEach((st, idx) => {
      const exists = payroll.some((p) => p.tenant_id === activeTenantId && p.user_id === st.id && p.month === genForm.month);
      if (exists) return;
      const base = st.role === 'INSTITUTION_ADMIN' ? Math.round(genForm.basic_default * 1.45) : genForm.basic_default;
      const hra = Math.round((base * Number(genForm.hra_pct)) / 100);
      const allowances = Number(genForm.allowances_default);
      const deductions = Number(genForm.deductions_default);
      const net = base + hra + allowances - deductions;
      added += 1;
      created.push({
        id: `PAY-${Date.now()}-${idx}`,
        tenant_id: activeTenantId,
        slip_no: `SAL-${activeInstitution?.code?.split('-')[0] || 'EDU'}-${genForm.month.replace('-', '')}-${String(idx + 1).padStart(2, '0')}`,
        user_id: st.id,
        month: genForm.month,
        basic_salary: base,
        hra,
        allowances,
        deductions,
        net_salary: net,
        working_days: Number(genForm.working_days),
        present_days: Number(genForm.working_days),
        status: 'PENDING',
        payment_date: '',
        payment_mode: '-',
      });
    });

    if (added === 0) {
      showToast(`Payroll for ${genForm.month} already exists for all staff`, 'info');
      setViewMode('LIST');
      return;
    }
    setPayroll((prev) => [...created, ...prev]);
    setMonthFilter(genForm.month);
    showSuccess('Payroll Batch Generated', `${added} salary slips generated for ${genForm.month}.`);
    setViewMode('LIST');
  };

  const markSalaryPaid = (slip) => {
    setPayroll((prev) =>
      prev.map((p) =>
        p.id === slip.id
          ? { ...p, status: 'PAID', payment_date: new Date().toISOString().slice(0, 10), payment_mode: 'Bank Transfer' }
          : p
      )
    );
    showToast(`Salary paid for ${getUser(slip.user_id)?.name || slip.slip_no}`);
  };

  const handleDeleteSlip = async (slip) => {
    const ok = await confirmAction({
      title: `Delete ${slip.slip_no}?`,
      text: 'This salary record will be removed.',
      confirmButtonText: 'Yes, Delete',
      confirmButtonColor: '#ef4444',
    });
    if (!ok) return;
    setPayroll((prev) => prev.filter((p) => p.id !== slip.id));
    showToast('Salary record deleted', 'warning');
  };

  const handleExport = () => {
    if (subTab === 'payroll') {
      exportToExcel({
        fileName: `staff_payroll_${monthFilter || 'all'}`,
        sheetName: 'Payroll',
        columns: [
          { header: 'Slip No', key: 'slip_no' },
          { header: 'Month', key: 'month' },
          { header: 'Staff Name', get: (r) => getUser(r.user_id)?.name || '-' },
          { header: 'Designation', get: (r) => getUser(r.user_id)?.designation || '-' },
          { header: 'Basic', key: 'basic_salary' },
          { header: 'HRA', key: 'hra' },
          { header: 'Allowances', key: 'allowances' },
          { header: 'Deductions', key: 'deductions' },
          { header: 'Net Salary', key: 'net_salary' },
          { header: 'Status', key: 'status' },
        ],
        rows: filteredPayroll,
      });
    } else {
      exportToExcel({
        fileName: `staff_attendance_${attDate || 'all'}`,
        sheetName: 'Staff Attendance',
        columns: [
          { header: 'Date', key: 'date' },
          { header: 'Staff Name', get: (r) => getUser(r.user_id)?.name || '-' },
          { header: 'Role', get: (r) => getUser(r.user_id)?.designation || '-' },
          { header: 'Check In', key: 'check_in' },
          { header: 'Status', key: 'status' },
          { header: 'Remarks', key: 'remarks' },
        ],
        rows: filteredStaffAtt,
      });
    }
    showSuccess('Exported to Excel');
  };

  if (viewMode === 'SLIP' && activeSlip) {
    const staff = getUser(activeSlip.user_id);
    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
            <ArrowLeft size={14} /> Back to Payroll
          </button>
          <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print Salary Slip
          </button>
        </div>

        <div className="receipt-sheet">
          <div className="receipt-header">
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{activeInstitution?.name}</h2>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                {activeInstitution?.city}, {activeInstitution?.state} • EMPLOYEE PAYSLIP
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12.5 }}>
              <div><strong>Slip No:</strong> {activeSlip.slip_no}</div>
              <div><strong>Pay Month:</strong> {activeSlip.month}</div>
            </div>
          </div>

          <div className="receipt-meta-grid">
            <div><strong>Employee:</strong> {staff?.name}</div>
            <div><strong>Designation:</strong> {staff?.designation}</div>
            <div><strong>Payable Days:</strong> {activeSlip.present_days} of {activeSlip.working_days}</div>
            <div><strong>Payment Mode:</strong> {activeSlip.payment_mode}</div>
          </div>

          <table className="erp-table">
            <thead>
              <tr>
                <th>Salary Component</th>
                <th>Category</th>
                <th style={{ textAlign: 'right' }}>Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Basic Salary</td><td>Earning</td><td style={{ textAlign: 'right' }}>₹{Number(activeSlip.basic_salary).toLocaleString('en-IN')}</td></tr>
              <tr><td>House Rent Allowance (HRA)</td><td>Earning</td><td style={{ textAlign: 'right' }}>₹{Number(activeSlip.hra).toLocaleString('en-IN')}</td></tr>
              <tr><td>Special &amp; Academic Allowance</td><td>Earning</td><td style={{ textAlign: 'right' }}>₹{Number(activeSlip.allowances).toLocaleString('en-IN')}</td></tr>
              <tr><td>PF, PT &amp; Tax Deductions</td><td>Deduction</td><td style={{ textAlign: 'right', color: '#ef4444' }}>-₹{Number(activeSlip.deductions).toLocaleString('en-IN')}</td></tr>
              <tr>
                <td colSpan={2}><strong>Net Take-Home Salary ({activeSlip.status})</strong></td>
                <td style={{ textAlign: 'right', fontSize: 16, fontWeight: 800, color: '#059669' }}>
                  ₹{Number(activeSlip.net_salary).toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, paddingTop: 14, borderTop: '1px dashed #cbd5e1', fontSize: 12, color: '#64748b' }}>
            <div>Employee Signature</div>
            <div>Authorized Accounts Officer • {activeInstitution?.name}</div>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'GENERATE') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Payroll
            </button>
            <h2 className="erp-card-title">Generate Monthly Payroll Batch</h2>
          </div>
          <button type="submit" form="payroll-gen-form" className="erp-btn-primary">
            <Layers size={15} /> Generate for {tenantStaff.length} Staff
          </button>
        </div>

        <form id="payroll-gen-form" onSubmit={handleGeneratePayroll} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Pay Month *</label><input type="month" className="erp-form-input" required value={genForm.month} onChange={(e) => setGenForm({ ...genForm, month: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Working Days</label><input type="number" className="erp-form-input" value={genForm.working_days} onChange={(e) => setGenForm({ ...genForm, working_days: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Base Salary (₹)</label><input type="number" className="erp-form-input" value={genForm.basic_default} onChange={(e) => setGenForm({ ...genForm, basic_default: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">HRA (%)</label><input type="number" className="erp-form-input" value={genForm.hra_pct} onChange={(e) => setGenForm({ ...genForm, hra_pct: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Allowances (₹)</label><input type="number" className="erp-form-input" value={genForm.allowances_default} onChange={(e) => setGenForm({ ...genForm, allowances_default: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Standard Deductions (₹)</label><input type="number" className="erp-form-input" value={genForm.deductions_default} onChange={(e) => setGenForm({ ...genForm, deductions_default: Number(e.target.value) })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'ROLLCALL') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back
            </button>
            <h2 className="erp-card-title">Mark Staff Daily Attendance ({attDate})</h2>
          </div>
          <button type="submit" form="staff-att-form" className="erp-btn-primary">
            <Save size={15} /> Save Staff Attendance
          </button>
        </div>

        <form id="staff-att-form" onSubmit={saveRollCall}>
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Designation</th>
                  <th>Status</th>
                  <th>Check-In Time</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {tenantStaff.map((st) => {
                  const row = rollCallDraft[st.id] || { status: 'PRESENT', check_in: '08:30 AM', remarks: '' };
                  return (
                    <tr key={st.id}>
                      <td><strong>{st.name}</strong></td>
                      <td>{st.designation}</td>
                      <td style={{ minWidth: 170 }}>
                        <SearchableSelect
                          options={STAFF_ATT_OPTIONS}
                          value={row.status}
                          onChange={(val) => setRollCallDraft((p) => ({ ...p, [st.id]: { ...row, status: val } }))}
                        />
                      </td>
                      <td>
                        <input
                          className="erp-form-input"
                          value={row.check_in}
                          onChange={(e) => setRollCallDraft((p) => ({ ...p, [st.id]: { ...row, check_in: e.target.value } }))}
                        />
                      </td>
                      <td>
                        <input
                          className="erp-form-input"
                          placeholder="Optional note..."
                          value={row.remarks}
                          onChange={(e) => setRollCallDraft((p) => ({ ...p, [st.id]: { ...row, remarks: e.target.value } }))}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </form>
      </div>
    );
  }

  const totalNet = filteredPayroll.reduce((acc, p) => acc + Number(p.net_salary || 0), 0);
  const paidCount = filteredPayroll.filter((p) => p.status === 'PAID').length;

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Briefcase size={18} color="#0284c7" />
          Staff Attendance &amp; Payroll
        </h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={handleExport}>
            <Download size={14} /> Export Excel
          </button>
          {isPrincipalOrAdmin && subTab === 'payroll' && (
            <>
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={approveAllPayroll}>
                <CheckCircle2 size={14} /> Approve All
              </button>
              <button
                type="button"
                className={payrollLocked ? 'erp-btn-danger erp-btn-sm' : 'erp-btn-secondary erp-btn-sm'}
                onClick={() => {
                  setPayrollLocked((p) => !p);
                  showToast(payrollLocked ? 'Payroll Unlocked for Revisions' : 'Monthly Payroll Locked');
                }}
              >
                {payrollLocked ? <Unlock size={14} /> : <Lock size={14} />}
                {payrollLocked ? 'Unlock Month' : 'Lock Month'}
              </button>
            </>
          )}
          {canManage && subTab === 'payroll' && !payrollLocked && (
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('GENERATE')}>
              <Layers size={14} /> Generate Monthly Batch
            </button>
          )}
        </div>
      </div>

      <div className="erp-tabs">
        <button type="button" className={`erp-tab-btn ${subTab === 'payroll' ? 'active' : ''}`} onClick={() => { setSubTab('payroll'); setPage(1); }}>
          Monthly Payroll &amp; Salary Slips ({filteredPayroll.length})
        </button>
        {isAdminView && (
          <button type="button" className={`erp-tab-btn ${subTab === 'staff_att' ? 'active' : ''}`} onClick={() => { setSubTab('staff_att'); setPage(1); }}>
            Staff Daily Attendance ({filteredStaffAtt.length})
          </button>
        )}
        {isAdminView && (
          <button type="button" className={`erp-tab-btn ${subTab === 'biometric' ? 'active' : ''}`} onClick={() => { setSubTab('biometric'); setPage(1); }}>
            Biometric Machine Sync &amp; Rules
          </button>
        )}
      </div>

      {subTab === 'biometric' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="modern-kpi-grid">
            <div className="modern-kpi-card">
              <div className="kpi-title-text">Device Status</div>
              <div className="kpi-value-text" style={{ color: machineOnline ? '#059669' : '#ef4444' }}>{machineOnline ? 'Online' : 'Offline'}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Last Sync: {lastSyncTime}</div>
            </div>
            <div className="modern-kpi-card">
              <div className="kpi-title-text">Pending Offline Punches</div>
              <div className="kpi-value-text" style={{ color: pendingPunches > 0 ? '#f59e0b' : '#059669' }}>{pendingPunches}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Auto-sync every 10 mins when online</div>
            </div>
            <div className="modern-kpi-card">
              <div className="kpi-title-text">Salary Release Day</div>
              <div className="kpi-value-text" style={{ color: '#0284c7' }}>Day {deductionRule.salary_release_day}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Auto-release approved slips monthly</div>
            </div>
          </div>

          <div className="erp-card" style={{ marginBottom: 0 }}>
            <div className="erp-card-header">
              <h3 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cpu size={16} color="#0284c7" /> Biometric Device &amp; Hourly Late Deduction Rules
              </h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => { setMachineOnline((p) => !p); setPendingPunches((n) => (machineOnline ? n + 4 : n)); }}>
                  {machineOnline ? 'Simulate Offline' : 'Go Online'}
                </button>
                <button type="button" className="erp-btn-primary erp-btn-sm" onClick={syncBiometricMachine}>
                  <RefreshCw size={14} /> Sync Machine Now
                </button>
              </div>
            </div>
            <div className="erp-form-grid">
              <div className="erp-form-group"><label className="erp-form-label">Late Deduction (₹ per Hour)</label><input type="number" className="erp-form-input" value={deductionRule.per_hour_deduction} onChange={(e) => setDeductionRule({ ...deductionRule, per_hour_deduction: Number(e.target.value) })} /></div>
              <div className="erp-form-group"><label className="erp-form-label">Grace Period (Minutes)</label><input type="number" className="erp-form-input" value={deductionRule.grace_minutes} onChange={(e) => setDeductionRule({ ...deductionRule, grace_minutes: Number(e.target.value) })} /></div>
              <div className="erp-form-group"><label className="erp-form-label">Deduction Mode</label><SearchableSelect options={[{ value: 'Full Hour', label: 'Full Hour' }, { value: 'Half Hour', label: 'Half Hour' }, { value: 'Minute-wise', label: 'Minute-wise' }]} value={deductionRule.deduction_mode} onChange={(val) => setDeductionRule({ ...deductionRule, deduction_mode: val })} /></div>
              <div className="erp-form-group"><label className="erp-form-label">Max Monthly Deduction Cap (₹)</label><input type="number" className="erp-form-input" value={deductionRule.max_deduction_limit} onChange={(e) => setDeductionRule({ ...deductionRule, max_deduction_limit: Number(e.target.value) })} /></div>
              <div className="erp-form-group"><label className="erp-form-label">Auto Salary Release Day (1-28)</label><input type="number" min={1} max={28} className="erp-form-input" value={deductionRule.salary_release_day} onChange={(e) => setDeductionRule({ ...deductionRule, salary_release_day: Number(e.target.value) })} /></div>
            </div>
          </div>
        </div>
      )}

      {subTab !== 'biometric' && (
        <>

      <div className="modern-kpi-grid" style={{ marginBottom: 16 }}>
        <div className="modern-kpi-card"><div className="kpi-title-text">Active Staff</div><div className="kpi-value-text">{tenantStaff.length}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">Payroll Volume</div><div className="kpi-value-text">₹{totalNet.toLocaleString('en-IN')}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">Slips Disbursed</div><div className="kpi-value-text" style={{ color: '#059669' }}>{paidCount} of {filteredPayroll.length}</div></div>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={subTab === 'payroll' ? 'Search slip no, staff, designation...' : 'Search staff name or remarks...'}
        extraFilters={
          subTab === 'payroll' ? (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="month" className="erp-form-input" value={monthFilter} onChange={(e) => { setMonthFilter(e.target.value); setPage(1); }} />
              {monthFilter && (
                <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setMonthFilter('')}>
                  All Months
                </button>
              )}
            </div>
          ) : (
            <input type="date" className="erp-form-input" value={attDate} onChange={(e) => { setAttDate(e.target.value); setPage(1); }} />
          )
        }
        actionLabel={canManage && subTab === 'staff_att' ? 'Mark Staff Roll-Call' : ''}
        onAction={canManage && subTab === 'staff_att' ? openRollCall : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'payroll' ? (
              <tr>
                <th>Slip No</th>
                <th>Month</th>
                <th>Staff Member</th>
                <th>Gross Pay</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            ) : (
              <tr>
                <th>Date</th>
                <th>Staff Member</th>
                <th>Designation</th>
                <th>Check In</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={8} className="erp-empty-cell">No records found.</td></tr>
            ) : subTab === 'payroll' ? (
              paginatedRows.map((p) => {
                const st = getUser(p.user_id);
                const gross = Number(p.basic_salary) + Number(p.hra) + Number(p.allowances);
                return (
                  <tr key={p.id}>
                    <td><code style={{ fontWeight: 700, color: '#0284c7' }}>{p.slip_no}</code></td>
                    <td>{p.month}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{st?.name || p.user_id}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{st?.designation}</div>
                    </td>
                    <td>₹{gross.toLocaleString('en-IN')}</td>
                    <td style={{ color: '#ef4444' }}>-₹{Number(p.deductions).toLocaleString('en-IN')}</td>
                    <td><strong>₹{Number(p.net_salary).toLocaleString('en-IN')}</strong></td>
                    <td>
                      <span className={`erp-status-pill ${p.status === 'PAID' ? 'pill-green' : 'pill-amber'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>
                      <div className="erp-actions-group">
                        <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => { setActiveSlip(p); setViewMode('SLIP'); }}>
                          <Printer size={13} /> Slip
                        </button>
                        {canManage && p.status !== 'PAID' && (
                          <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => markSalaryPaid(p)}>
                            <CheckCircle2 size={13} /> Pay
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" className="erp-btn-icon btn-delete" title="Delete Slip" onClick={() => handleDeleteSlip(p)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              paginatedRows.map((a) => {
                const st = getUser(a.user_id);
                return (
                  <tr key={a.id}>
                    <td><strong>{a.date}</strong></td>
                    <td><strong>{st?.name || a.user_id}</strong></td>
                    <td>{st?.designation || '-'}</td>
                    <td>{a.check_in}</td>
                    <td>
                      <span className={`erp-status-pill ${a.status === 'PRESENT' ? 'pill-green' : a.status === 'ABSENT' ? 'pill-red' : 'pill-amber'}`}>
                        {a.status}
                      </span>
                    </td>
                    <td>{a.remarks || '-'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={safePage} totalItems={activeRows.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      )}
    </div>
  );
}
