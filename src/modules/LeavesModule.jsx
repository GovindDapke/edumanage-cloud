import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, FileText, PlaneTakeoff, Save, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { showError, showSuccess, showToast } from '../utils/swal';

export default function LeavesModule({ selectedChildId }) {
  const {
    currentUser,
    activeTenantId,
    students,
    leaves,
    setLeaves,
    staffAttendance,
    setStaffAttendance,
    getStatusOptions,
    hasPermission,
    logActivity,
  } = useApp();

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [rejectDrafts, setRejectDrafts] = useState({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [form, setForm] = useState({ from_date: '2026-12-01', to_date: '2026-12-02', reason: '', reason_category: 'Fever / Medical', doc_name: '', applicant_id: '' });

  const canApprove = hasPermission('leaves', 'edit') || ['PRINCIPAL', 'INSTITUTION_ADMIN', 'SUPER_ADMIN'].includes(currentUser?.role);
  const leaveStatuses = getStatusOptions(activeTenantId, 'LEAVE', true);
  const tenantStudents = useMemo(() => students.filter((s) => s.tenant_id === activeTenantId), [students, activeTenantId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leaves
      .filter((l) => l.tenant_id === activeTenantId)
      .filter((l) => {
        if (currentUser?.role === 'STUDENT') return l.applicant_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return l.applicant_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        return true;
      })
      .filter((l) => {
        const matchQ = !q || l.applicant_name.toLowerCase().includes(q) || l.reason.toLowerCase().includes(q);
        const matchStatus = !statusFilter || l.status_code === statusFilter;
        return matchQ && matchStatus;
      });
  }, [leaves, activeTenantId, currentUser, selectedChildId, search, statusFilter]);

  const { rows: paginatedRows, safePage } = paginateItems(filtered, page, pageSize);

  const openApply = () => {
    const defaultStuId = currentUser?.role === 'STUDENT' ? currentUser.student_id : currentUser?.role === 'PARENT' ? selectedChildId || (currentUser.child_ids || [])[0] : '';
    setForm({ from_date: new Date().toISOString().slice(0, 10), to_date: new Date().toISOString().slice(0, 10), reason: '', reason_category: 'Fever / Medical', doc_name: '', applicant_id: defaultStuId });
    setViewMode('FORM');
  };

  const handleApply = (e) => {
    e.preventDefault();
    let applicantName = currentUser?.name;
    let applicantType = 'STAFF';
    let programName = currentUser?.designation || 'Faculty';
    let applicantId = currentUser?.id;

    if (currentUser?.role === 'STUDENT' || currentUser?.role === 'PARENT' || form.applicant_id) {
      const stu = tenantStudents.find((s) => s.id === form.applicant_id);
      if (stu) {
        applicantName = stu.full_name;
        applicantType = 'STUDENT';
        programName = `Roll ${stu.roll_no}`;
        applicantId = stu.id;
      }
    }

    setLeaves((prev) => [
      {
        id: `LV-${Date.now()}`,
        tenant_id: activeTenantId,
        applicant_type: applicantType,
        applicant_id: applicantId,
        applicant_name: applicantName,
        program_name: programName,
        from_date: form.from_date,
        to_date: form.to_date,
        reason: `[${form.reason_category || 'General'}] ${form.reason}`,
        doc_name: form.doc_name || '',
        decision_remark: '',
        status_code: leaveStatuses[0]?.value || 'PENDING',
      },
      ...prev,
    ]);
    logActivity('Leaves', 'Leave Applied', `${applicantName} (${form.from_date} to ${form.to_date})`);
    showSuccess('Leave Request Submitted');
    setViewMode('LIST');
  };

  const updateLeaveStatus = (row, statusCode, remarkText = '') => {
    const isRejected = statusCode === 'REJECTED';
    const isApproved = statusCode === 'APPROVED';
    if (isRejected && !remarkText.trim()) {
      showError('Rejection Remark Required', 'Please enter a remark explaining why the leave was rejected.');
      return;
    }

    setLeaves((prev) =>
      prev.map((l) =>
        l.id === row.id
          ? {
              ...l,
              status_code: statusCode,
              decision_remark: remarkText.trim() || (isApproved ? `Approved by ${currentUser?.name || 'Principal'}` : l.decision_remark),
            }
          : l
      )
    );

    // Sync Staff/Teacher Leave Decision with Staff Attendance & Payroll
    if (row.applicant_type === 'STAFF' && (isRejected || isApproved)) {
      const attStatus = isApproved ? 'ON_LEAVE' : 'ABSENT';
      setStaffAttendance((prev) => [
        {
          id: `SA-LV-${Date.now()}`,
          tenant_id: activeTenantId,
          user_id: row.applicant_id,
          date: row.from_date,
          check_in: '-',
          status: attStatus,
          remarks: isRejected
            ? `Leave Rejected (${remarkText.trim()}) -> Unpaid Absent`
            : `Approved Paid Leave (${row.reason})`,
        },
        ...prev.filter((sa) => !(sa.tenant_id === activeTenantId && sa.user_id === row.applicant_id && sa.date === row.from_date)),
      ]);
      logActivity('Payroll & Leaves', `Staff Leave ${statusCode}`, `${row.applicant_name}: marked ${attStatus} for ${row.from_date}`);
      showToast(
        isRejected
          ? `${row.applicant_name} marked ABSENT (no pay) for ${row.from_date}`
          : `${row.applicant_name} approved ON_LEAVE (paid) for ${row.from_date}`,
        isRejected ? 'warning' : 'success'
      );
      return;
    }
    showToast(`Leave marked ${statusCode}`);
  };

  if (viewMode === 'FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Leaves
            </button>
            <h2 className="erp-card-title">Submit Leave Request</h2>
          </div>
          <button type="submit" form="leave-form" className="erp-btn-primary">
            <Save size={15} /> Submit Leave
          </button>
        </div>

        <form id="leave-form" onSubmit={handleApply} className="erp-form-grid">
          {canApprove && (
            <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="erp-form-label">Applicant (leave as Self for Staff Leave)</label>
              <SearchableSelect
                options={[{ value: '', label: `${currentUser?.name} (Self)` }, ...tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))]}
                value={form.applicant_id}
                onChange={(val) => setForm({ ...form, applicant_id: val })}
              />
            </div>
          )}
          <div className="erp-form-group"><label className="erp-form-label">From Date *</label><input type="date" className="erp-form-input" required value={form.from_date} onChange={(e) => setForm({ ...form, from_date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">To Date *</label><input type="date" className="erp-form-input" required value={form.to_date} onChange={(e) => setForm({ ...form, to_date: e.target.value })} /></div>
          <div className="erp-form-group">
            <label className="erp-form-label">Leave Category *</label>
            <SearchableSelect
              options={[
                { value: 'Fever / Medical', label: 'Fever / Medical' },
                { value: 'Family Function', label: 'Family Function' },
                { value: 'Personal / Urgent Work', label: 'Personal / Urgent Work' },
                { value: 'Official Duty', label: 'Official Duty' },
              ]}
              value={form.reason_category || 'Fever / Medical'}
              onChange={(val) => setForm({ ...form, reason_category: val })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Supporting Document (Medical / Note)</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="erp-form-input"
              onChange={(e) => setForm({ ...form, doc_name: e.target.files?.[0]?.name || 'medical_note.pdf' })}
            />
            {form.doc_name && <div style={{ fontSize: 11.5, color: '#059669', marginTop: 3 }}>Attached: {form.doc_name}</div>}
          </div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Reason Details *</label><textarea rows={4} className="erp-form-textarea" required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason for leave request..." /></div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <PlaneTakeoff size={18} color="#0284c7" />
          Student &amp; Staff Leave Management
        </h2>
        <button
          type="button"
          className="erp-btn-secondary erp-btn-sm"
          onClick={() => {
            exportToExcel({
              fileName: 'leave_requests',
              sheetName: 'Leaves',
              columns: [
                { header: 'Applicant', key: 'applicant_name' },
                { header: 'Type', key: 'applicant_type' },
                { header: 'From', key: 'from_date' },
                { header: 'To', key: 'to_date' },
                { header: 'Reason', key: 'reason' },
                { header: 'Status', key: 'status_code' },
              ],
              rows: filtered,
            });
            showSuccess('Leave Requests Exported');
          }}
        >
          <Download size={14} /> Export Excel
        </button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search applicant or reason..."
        statusOptions={leaveStatuses}
        statusValue={statusFilter}
        onStatusChange={(val) => { setStatusFilter(val); setPage(1); }}
        actionLabel="Apply Leave"
        onAction={openApply}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Type</th>
              <th>Dates</th>
              <th>Reason</th>
              <th>Status</th>
              {canApprove && <th style={{ textAlign: 'right' }}>Update</th>}
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={canApprove ? 6 : 5} className="erp-empty-cell">No leave requests found.</td></tr>
            ) : (
              paginatedRows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{row.applicant_name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{row.program_name}</div>
                  </td>
                  <td><span className="erp-status-pill pill-blue">{row.applicant_type}</span></td>
                  <td>{row.from_date} → {row.to_date}</td>
                  <td>
                    <div>{row.reason}</div>
                    {row.doc_name && (
                      <div style={{ fontSize: 11, color: '#0284c7', marginTop: 2 }}>
                        <FileText size={11} style={{ marginRight: 3, verticalAlign: 'middle' }} />{row.doc_name}
                      </div>
                    )}
                    {row.decision_remark && (
                      <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                        Remark: <strong>{row.decision_remark}</strong>
                      </div>
                    )}
                  </td>
                  <td><StatusBadge moduleKey="LEAVE" statusCode={row.status_code} /></td>
                  {canApprove && (
                    <td style={{ textAlign: 'right', minWidth: 230 }}>
                      {row.status_code === 'PENDING' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'flex-end' }}>
                          <input
                            className="erp-form-input"
                            style={{ fontSize: 11.5, padding: '4px 8px', width: '100%' }}
                            placeholder="Remark (required to reject)..."
                            value={rejectDrafts[row.id] || ''}
                            onChange={(e) => setRejectDrafts((p) => ({ ...p, [row.id]: e.target.value }))}
                          />
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="erp-btn-primary erp-btn-sm"
                              style={{ background: '#059669', padding: '4px 8px', fontSize: 11 }}
                              onClick={() => updateLeaveStatus(row, 'APPROVED', rejectDrafts[row.id] || '')}
                            >
                              <CheckCircle2 size={12} /> Approve
                            </button>
                            <button
                              type="button"
                              className="erp-btn-danger erp-btn-sm"
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => updateLeaveStatus(row, 'REJECTED', rejectDrafts[row.id] || '')}
                            >
                              <XCircle size={12} /> Reject
                            </button>
                          </div>
                        </div>
                      ) : (
                        <SearchableSelect options={leaveStatuses} value={row.status_code} onChange={(val) => updateLeaveStatus(row, val, row.decision_remark || 'Status updated')} />
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={safePage} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
