import React, { useMemo, useState } from 'react';
import { ArrowLeft, Download, PlaneTakeoff, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { showSuccess, showToast } from '../utils/swal';

export default function LeavesModule({ selectedChildId }) {
  const { currentUser, activeTenantId, students, leaves, setLeaves, getStatusOptions, hasPermission } = useApp();

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [form, setForm] = useState({ from_date: '2026-12-01', to_date: '2026-12-02', reason: '', applicant_id: '' });

  const canApprove = hasPermission('leaves', 'edit');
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
    const defaultStuId = currentUser?.role === 'STUDENT' ? currentUser.student_id : currentUser?.role === 'PARENT' ? selectedChildId || (currentUser.child_ids || [])[0] : tenantStudents[0]?.id || '';
    setForm({ from_date: '2026-12-04', to_date: '2026-12-05', reason: '', applicant_id: defaultStuId });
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

    setLeaves((prev) => [{ id: `LV-${Date.now()}`, tenant_id: activeTenantId, applicant_type: applicantType, applicant_id: applicantId, applicant_name: applicantName, program_name: programName, from_date: form.from_date, to_date: form.to_date, reason: form.reason, status_code: leaveStatuses[0]?.value || 'PENDING' }, ...prev]);
    showSuccess('Leave Request Submitted');
    setViewMode('LIST');
  };

  const updateLeaveStatus = (id, statusCode) => {
    setLeaves((prev) => prev.map((l) => (l.id === id ? { ...l, status_code: statusCode } : l)));
    showToast('Leave status updated');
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
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Reason *</label><textarea rows={4} className="erp-form-textarea" required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason for leave request..." /></div>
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
                  <td>{row.reason}</td>
                  <td><StatusBadge moduleKey="LEAVE" statusCode={row.status_code} /></td>
                  {canApprove && (
                    <td style={{ textAlign: 'right', minWidth: 180 }}>
                      <SearchableSelect options={leaveStatuses} value={row.status_code} onChange={(val) => updateLeaveStatus(row.id, val)} />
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
