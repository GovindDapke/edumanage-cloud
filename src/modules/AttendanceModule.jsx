import React, { useMemo, useState } from 'react';
import { CheckSquare, MessageSquare, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Modal from '../components/common/Modal';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { showSuccess, showToast } from '../utils/swal';

export default function AttendanceModule({ selectedChildId }) {
  const { currentUser, activeTenantId, activeInstitution, students, programs, divisions, attendance, setAttendance, getStatusOptions, hasPermission } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [isMarkOpen, setIsMarkOpen] = useState(false);
  const [markForm, setMarkForm] = useState({ date: '2026-11-27', student_id: '', status_code: 'PRESENT', remarks: '', whatsapp_sent: true });

  const canMark = hasPermission('attendance', 'create') || hasPermission('attendance', 'edit');
  const attendanceStatuses = getStatusOptions(activeTenantId, 'ATTENDANCE', true);
  const tenantStudents = useMemo(() => students.filter((s) => s.tenant_id === activeTenantId), [students, activeTenantId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendance
      .filter((a) => a.tenant_id === activeTenantId)
      .filter((a) => {
        if (currentUser?.role === 'STUDENT') return a.student_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return a.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        return true;
      })
      .filter((a) => {
        const stu = tenantStudents.find((s) => s.id === a.student_id);
        const matchQ = !q || (stu?.full_name || '').toLowerCase().includes(q) || a.date.includes(q) || (a.remarks || '').toLowerCase().includes(q);
        const matchStatus = !statusFilter || a.status_code === statusFilter;
        return matchQ && matchStatus;
      });
  }, [attendance, activeTenantId, currentUser, selectedChildId, tenantStudents, search, statusFilter]);

  const { rows: paginatedRows, safePage } = paginateItems(filtered, page, pageSize);

  const getStudent = (id) => tenantStudents.find((s) => s.id === id);
  const getProgramName = (id) => programs.find((p) => p.id === id)?.name || '-';
  const getDivisionName = (id) => divisions.find((d) => d.id === id)?.name || '-';

  const openMarkModal = () => {
    setMarkForm({ date: '2026-11-27', student_id: tenantStudents[0]?.id || '', status_code: attendanceStatuses[0]?.value || 'PRESENT', remarks: '', whatsapp_sent: true });
    setIsMarkOpen(true);
  };

  const handleSaveMark = (e) => {
    e.preventDefault();
    const stu = getStudent(markForm.student_id);
    if (!stu) return;
    setAttendance((prev) => [{ id: `ATT-${Date.now()}`, tenant_id: activeTenantId, date: markForm.date, student_id: stu.id, program_id: stu.program_id, division_id: stu.division_id, status_code: markForm.status_code, remarks: markForm.remarks, whatsapp_sent: markForm.whatsapp_sent }, ...prev]);
    showSuccess('Attendance Recorded', markForm.whatsapp_sent ? `Saved & WhatsApp alert queued for ${stu.parent_phone}.` : `Saved for ${stu.full_name}.`);
    setIsMarkOpen(false);
  };

  const quickStatusUpdate = (row, nextCode) => {
    setAttendance((prev) => prev.map((a) => (a.id === row.id ? { ...a, status_code: nextCode } : a)));
    showToast('Attendance updated');
  };

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckSquare size={18} color="#0284c7" />
          Daily Attendance &amp; WhatsApp Alerts
        </h2>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search student, date, remarks..."
        statusOptions={attendanceStatuses}
        statusValue={statusFilter}
        onStatusChange={(val) => { setStatusFilter(val); setPage(1); }}
        actionLabel={canMark ? 'Mark Attendance' : ''}
        onAction={canMark ? openMarkModal : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Student</th>
              <th>{activeInstitution?.program_label || 'Class'}</th>
              <th>Status</th>
              <th>WhatsApp</th>
              <th>Remarks</th>
              {canMark && <th style={{ textAlign: 'right' }}>Update</th>}
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={canMark ? 7 : 6} className="erp-empty-cell">No attendance entries found.</td></tr>
            ) : (
              paginatedRows.map((row) => {
                const stu = getStudent(row.student_id);
                return (
                  <tr key={row.id}>
                    <td><strong>{row.date}</strong></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{stu?.full_name || row.student_id}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>Roll: {stu?.roll_no}</div>
                    </td>
                    <td>{getProgramName(row.program_id)} • {getDivisionName(row.division_id)}</td>
                    <td><StatusBadge moduleKey="ATTENDANCE" statusCode={row.status_code} /></td>
                    <td>
                      {row.whatsapp_sent ? (
                        <span className="erp-status-pill pill-teal"><MessageSquare size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />Sent</span>
                      ) : (
                        <span style={{ fontSize: 12, color: '#94a3b8' }}>Not triggered</span>
                      )}
                    </td>
                    <td>{row.remarks || '-'}</td>
                    {canMark && (
                      <td style={{ textAlign: 'right', minWidth: 170 }}>
                        <SearchableSelect options={attendanceStatuses} value={row.status_code} onChange={(val) => quickStatusUpdate(row, val)} />
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={safePage} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />

      <Modal isOpen={isMarkOpen} onClose={() => setIsMarkOpen(false)} title="Mark Student Attendance" wide>
        <form id="att-form" onSubmit={handleSaveMark} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Date *</label><input type="date" className="erp-form-input" required value={markForm.date} onChange={(e) => setMarkForm({ ...markForm, date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={markForm.student_id} onChange={(val) => setMarkForm({ ...markForm, student_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Attendance Status (Master) *</label><SearchableSelect options={attendanceStatuses} value={markForm.status_code} onChange={(val) => setMarkForm({ ...markForm, status_code: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Remarks</label><input className="erp-form-input" value={markForm.remarks} onChange={(e) => setMarkForm({ ...markForm, remarks: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="erp-switch">
              <input type="checkbox" checked={markForm.whatsapp_sent} onChange={(e) => setMarkForm({ ...markForm, whatsapp_sent: e.target.checked })} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>Send automated WhatsApp notification to Parent</span>
            </label>
          </div>
        </form>
        <div className="erp-modal-actions">
          <button type="button" className="erp-btn-secondary" onClick={() => setIsMarkOpen(false)}>Cancel</button>
          <button type="submit" form="att-form" className="erp-btn-primary"><Plus size={14} /> Save Attendance</button>
        </div>
      </Modal>
    </div>
  );
}
