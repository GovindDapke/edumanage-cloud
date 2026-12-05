import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bell, Calendar, Download, Edit3, LayoutGrid, List, MapPin, RefreshCw, Save, Trash2, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { exportToExcel } from '../utils/excel';
import { confirmAction, showError, showSuccess, showToast } from '../utils/swal';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TimetableModule() {
  const {
    activeTenantId,
    activeInstitution,
    programs,
    divisions,
    subjects,
    users,
    timetable,
    setTimetable,
    substitutions,
    setSubstitutions,
    hasPermission,
    logActivity,
  } = useApp();

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM' | 'SUBS_FORM'
  const [layoutMode, setLayoutMode] = useState('GRID'); // 'GRID' | 'TABLE' | 'SUBS' | 'TEACHERS'
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [subsForm, setSubsForm] = useState({ date: new Date().toISOString().slice(0, 10), time_slot: '09:30 - 10:20', program_id: '', division_id: '', absent_teacher: '', substitute_teacher: '', subject_name: '', reason: 'Leave Coverage' });

  const [form, setForm] = useState({
    program_id: '',
    division_id: '',
    day: 'Monday',
    time_slot: '11:30 - 12:20',
    subject_id: '',
    teacher_name: '',
    room: 'Room 101',
  });

  const canEdit = hasPermission('timetable', 'create') || hasPermission('timetable', 'edit');
  const canDelete = hasPermission('timetable', 'delete');
  const programLabel = activeInstitution?.program_label || 'Class';
  const divisionLabel = activeInstitution?.division_label || 'Section';

  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantDivisions = divisions.filter((d) => d.tenant_id === activeTenantId && d.is_active);
  const tenantSubjects = subjects.filter((s) => s.tenant_id === activeTenantId && s.is_active);

  const getProgramName = (id) => programs.find((p) => p.id === id)?.name || '-';
  const getDivisionName = (id) => divisions.find((d) => d.id === id)?.name || '-';
  const getSubjectName = (id) => subjects.find((s) => s.id === id)?.name || '-';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return timetable
      .filter((t) => t.tenant_id === activeTenantId)
      .filter((t) => !programFilter || t.program_id === programFilter)
      .filter((t) => {
        if (!q) return true;
        const subName = getSubjectName(t.subject_id);
        return (
          t.day.toLowerCase().includes(q) ||
          t.teacher_name.toLowerCase().includes(q) ||
          subName.toLowerCase().includes(q) ||
          t.room.toLowerCase().includes(q)
        );
      });
  }, [timetable, activeTenantId, programFilter, search, subjects]);

  const { rows: paginatedRows, safePage } = paginateItems(filtered, page, pageSize);

  const openAdd = () => {
    const prog = tenantPrograms[0]?.id || '';
    const div = tenantDivisions.find((d) => d.program_id === prog)?.id || '';
    setEditingId(null);
    setForm({
      program_id: prog,
      division_id: div,
      day: 'Monday',
      time_slot: '11:30 - 12:20',
      subject_id: tenantSubjects[0]?.id || '',
      teacher_name: 'Prof. Rajesh Kulkarni',
      room: 'Room 201',
    });
    setViewMode('FORM');
  };

  const openEdit = (row) => {
    setEditingId(row.id);
    setForm({ ...row });
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    const conflict = timetable.find(
      (t) =>
        t.tenant_id === activeTenantId &&
        t.id !== editingId &&
        t.day === form.day &&
        t.time_slot.trim().toLowerCase() === form.time_slot.trim().toLowerCase() &&
        (t.teacher_name.trim().toLowerCase() === form.teacher_name.trim().toLowerCase() ||
          t.room.trim().toLowerCase() === form.room.trim().toLowerCase() ||
          (t.program_id === form.program_id && t.division_id === form.division_id))
    );
    if (conflict) {
      showError(
        'Schedule Conflict Detected',
        `${form.day} (${form.time_slot}) already has ${getSubjectName(conflict.subject_id)} with ${conflict.teacher_name} in ${conflict.room}.`
      );
      return;
    }

    if (editingId) {
      setTimetable((prev) => prev.map((t) => (t.id === editingId ? { ...t, ...form } : t)));
      showSuccess('Timetable Slot Updated');
    } else {
      setTimetable((prev) => [{ ...form, id: `TT-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      showSuccess('Timetable Slot Added');
    }
    setViewMode('LIST');
  };

  const handleDelete = async (row) => {
    const ok = await confirmAction({
      title: `Remove ${row.day} (${row.time_slot})?`,
      text: `${getSubjectName(row.subject_id)} lecture slot will be deleted.`,
      confirmButtonText: 'Yes, Delete',
      confirmButtonColor: '#ef4444',
    });
    if (!ok) return;
    setTimetable((prev) => prev.filter((t) => t.id !== row.id));
    showToast('Lecture slot removed', 'warning');
  };

  const handleExport = () => {
    exportToExcel({
      fileName: 'timetable_schedule',
      sheetName: 'Timetable',
      columns: [
        { header: 'Day', key: 'day' },
        { header: 'Time Slot', key: 'time_slot' },
        { header: programLabel, get: (r) => getProgramName(r.program_id) },
        { header: divisionLabel, get: (r) => getDivisionName(r.division_id) },
        { header: 'Subject', get: (r) => getSubjectName(r.subject_id) },
        { header: 'Faculty', key: 'teacher_name' },
        { header: 'Room', key: 'room' },
      ],
      rows: filtered,
    });
    showSuccess('Timetable Exported');
  };

  const tenantTeachers = (users || []).filter((u) => u.tenant_id === activeTenantId && u.role === 'TEACHER' && u.is_active);
  const tenantSubs = (substitutions || []).filter((s) => s.tenant_id === activeTenantId);

  const openAddSub = () => {
    setSubsForm({
      date: new Date().toISOString().slice(0, 10),
      time_slot: '09:30 - 10:20',
      program_id: tenantPrograms[0]?.id || '',
      division_id: tenantDivisions[0]?.id || '',
      absent_teacher: tenantTeachers[1]?.name || 'Sneha Joshi',
      substitute_teacher: tenantTeachers[0]?.name || 'Prof. Rajesh Kulkarni',
      subject_name: tenantSubjects[0]?.name || 'Mathematics',
      reason: 'Teacher Leave Coverage',
    });
    setViewMode('SUBS_FORM');
  };

  const handleSaveSub = (e) => {
    e.preventDefault();
    setSubstitutions((prev) => [{ ...subsForm, id: `SUBS-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
    logActivity('Timetable', 'Substitution Assigned', `${subsForm.substitute_teacher} replacing ${subsForm.absent_teacher} (${subsForm.date})`);
    showSuccess('Substitution Teacher Scheduled');
    setLayoutMode('SUBS');
    setViewMode('LIST');
  };

  const triggerPeriodBell = () => {
    logActivity('Timetable', 'Period-End Bell Triggered', 'Lecture end bell notification dispatched to staff & classes');
    showSuccess('Period-End Bell Rung!', 'Push alert sent: Current teaching lecture period has ended. Please transition to the next period.');
  };

  if (viewMode === 'SUBS_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Timetable
            </button>
            <h2 className="erp-card-title">Assign Substitute Teacher</h2>
          </div>
          <button type="submit" form="subs-form" className="erp-btn-primary">
            <Save size={15} /> Save Substitution
          </button>
        </div>

        <form id="subs-form" onSubmit={handleSaveSub} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Date *</label><input type="date" className="erp-form-input" required value={subsForm.date} onChange={(e) => setSubsForm({ ...subsForm, date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Period Time Slot *</label><input className="erp-form-input" required value={subsForm.time_slot} onChange={(e) => setSubsForm({ ...subsForm, time_slot: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">{programLabel}</label><SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={subsForm.program_id} onChange={(val) => setSubsForm({ ...subsForm, program_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">{divisionLabel}</label><SearchableSelect options={tenantDivisions.filter((d) => !subsForm.program_id || d.program_id === subsForm.program_id).map((d) => ({ value: d.id, label: d.name }))} value={subsForm.division_id} onChange={(val) => setSubsForm({ ...subsForm, division_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Absent Teacher *</label><input className="erp-form-input" required value={subsForm.absent_teacher} onChange={(e) => setSubsForm({ ...subsForm, absent_teacher: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Substitute Teacher *</label><input className="erp-form-input" required value={subsForm.substitute_teacher} onChange={(e) => setSubsForm({ ...subsForm, substitute_teacher: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Subject</label><input className="erp-form-input" value={subsForm.subject_name} onChange={(e) => setSubsForm({ ...subsForm, subject_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Reason</label><input className="erp-form-input" value={subsForm.reason} onChange={(e) => setSubsForm({ ...subsForm, reason: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Timetable
            </button>
            <h2 className="erp-card-title">{editingId ? 'Edit Lecture Slot' : 'Add Timetable Lecture Slot'}</h2>
          </div>
          <button type="submit" form="tt-form" className="erp-btn-primary">
            <Save size={15} /> {editingId ? 'Update Slot' : 'Save Slot'}
          </button>
        </div>

        <form id="tt-form" onSubmit={handleSave} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">{programLabel} *</label><SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={form.program_id} onChange={(val) => { const div = tenantDivisions.find((d) => d.program_id === val)?.id || ''; setForm({ ...form, program_id: val, division_id: div }); }} /></div>
          <div className="erp-form-group"><label className="erp-form-label">{divisionLabel} *</label><SearchableSelect options={tenantDivisions.filter((d) => d.program_id === form.program_id).map((d) => ({ value: d.id, label: d.name }))} value={form.division_id} onChange={(val) => setForm({ ...form, division_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Day *</label><SearchableSelect options={DAYS.map((d) => ({ value: d, label: d }))} value={form.day} onChange={(val) => setForm({ ...form, day: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Time Slot *</label><input className="erp-form-input" required value={form.time_slot} onChange={(e) => setForm({ ...form, time_slot: e.target.value })} placeholder="e.g. 09:30 - 10:20" /></div>
          <div className="erp-form-group"><label className="erp-form-label">Subject *</label><SearchableSelect options={tenantSubjects.map((s) => ({ value: s.id, label: s.name }))} value={form.subject_id} onChange={(val) => setForm({ ...form, subject_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Faculty Name *</label><input className="erp-form-input" required value={form.teacher_name} onChange={(e) => setForm({ ...form, teacher_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Room Number</label><input className="erp-form-input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={18} color="#0284c7" />
            Weekly Class Timetable, Substitutions &amp; Faculty Directory
          </h2>
          {activeInstitution?.live_location_enabled && (
            <div style={{ fontSize: 11.5, color: '#059669', marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={12} /> School-Hours Live Campus Check-In Tracking Active (Enabled by Super Admin)
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={triggerPeriodBell}>
            <Bell size={14} color="#f59e0b" /> Ring Period Bell
          </button>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={handleExport}>
            <Download size={14} /> Export Excel
          </button>
          <button
            type="button"
            className={`erp-btn-sm ${layoutMode === 'GRID' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
            onClick={() => setLayoutMode('GRID')}
          >
            <LayoutGrid size={14} /> Weekly Grid
          </button>
          <button
            type="button"
            className={`erp-btn-sm ${layoutMode === 'TABLE' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
            onClick={() => setLayoutMode('TABLE')}
          >
            <List size={14} /> List View
          </button>
          <button
            type="button"
            className={`erp-btn-sm ${layoutMode === 'SUBS' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
            onClick={() => setLayoutMode('SUBS')}
          >
            <RefreshCw size={14} /> Substitutions ({tenantSubs.length})
          </button>
          <button
            type="button"
            className={`erp-btn-sm ${layoutMode === 'TEACHERS' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
            onClick={() => setLayoutMode('TEACHERS')}
          >
            <Users size={14} /> Faculty Details ({tenantTeachers.length})
          </button>
        </div>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search day, subject, faculty, room..."
        extraFilters={
          <div style={{ minWidth: 200 }}>
            <SearchableSelect
              options={[{ value: '', label: `All ${programLabel}s` }, ...tenantPrograms.map((p) => ({ value: p.id, label: p.name }))]}
              value={programFilter}
              onChange={(val) => { setProgramFilter(val); setPage(1); }}
            />
          </div>
        }
        actionLabel={canEdit ? (layoutMode === 'SUBS' ? 'Assign Substitute' : 'Add Schedule Slot') : ''}
        onAction={canEdit ? (layoutMode === 'SUBS' ? openAddSub : openAdd) : null}
      />

      {layoutMode === 'SUBS' ? (
        <div className="erp-table-responsive">
          <table className="erp-table">
            <thead>
              <tr><th>Date</th><th>Time Slot</th><th>{programLabel}</th><th>Absent Teacher</th><th>Substitute Teacher</th><th>Subject &amp; Reason</th></tr>
            </thead>
            <tbody>
              {tenantSubs.length === 0 ? (
                <tr><td colSpan={6} className="erp-empty-cell">No teacher substitutions scheduled.</td></tr>
              ) : (
                tenantSubs.map((sb) => (
                  <tr key={sb.id}>
                    <td><strong>{sb.date}</strong></td>
                    <td><span className="erp-status-pill pill-blue">{sb.time_slot}</span></td>
                    <td>{getProgramName(sb.program_id)} ({getDivisionName(sb.division_id)})</td>
                    <td style={{ color: '#dc2626' }}>{sb.absent_teacher}</td>
                    <td><strong style={{ color: '#059669' }}>{sb.substitute_teacher}</strong></td>
                    <td><strong>{sb.subject_name}</strong> <div style={{ fontSize: 11.5, color: '#64748b' }}>{sb.reason}</div></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : layoutMode === 'TEACHERS' ? (
        <div className="erp-table-responsive">
          <table className="erp-table">
            <thead>
              <tr><th>Teacher Name</th><th>Designation</th><th>Department</th><th>Weekly Lectures</th><th>Assigned Classes &amp; Lecture Duration</th></tr>
            </thead>
            <tbody>
              {tenantTeachers.map((tch) => {
                const slots = timetable.filter((t) => t.tenant_id === activeTenantId && t.teacher_name.toLowerCase().includes(tch.name.split(' ')[0].toLowerCase()));
                const assignedProgs = Array.from(new Set(slots.map((s) => `${getProgramName(s.program_id)} (${getSubjectName(s.subject_id)})`))).join(', ');
                return (
                  <tr key={tch.id}>
                    <td><strong>{tch.name}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>{tch.email}</div></td>
                    <td>{tch.designation || 'Faculty'}</td>
                    <td>{tch.department || 'Academics'}</td>
                    <td><span className="erp-status-pill pill-purple">{slots.length} periods/wk</span></td>
                    <td>{assignedProgs || 'All Assigned Sections'} <div style={{ fontSize: 11, color: '#64748b' }}>Avg duration: 50 mins per lecture</div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : layoutMode === 'GRID' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 12,
          }}
        >
          {DAYS.map((day) => {
            const daySlots = filtered
              .filter((s) => s.day === day)
              .sort((a, b) => a.time_slot.localeCompare(b.time_slot));
            return (
              <div
                key={day}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: 6 }}>
                  <strong style={{ fontSize: 13.5, color: '#0f172a' }}>{day}</strong>
                  <span className="erp-badge badge-blue">{daySlots.length}</span>
                </div>
                {daySlots.length === 0 ? (
                  <div style={{ fontSize: 12, color: '#94a3b8', padding: '12px 0', textAlign: 'center' }}>No lectures</div>
                ) : (
                  daySlots.map((slot) => (
                    <div
                      key={slot.id}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderLeft: '3px solid #0284c7',
                        borderRadius: 8,
                        padding: '8px 10px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#0284c7' }}>{slot.time_slot}</span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {canEdit && (
                            <button type="button" className="erp-btn-icon btn-edit" title="Edit Slot" onClick={() => openEdit(slot)}>
                              <Edit3 size={12} />
                            </button>
                          )}
                          {canDelete && (
                            <button type="button" className="erp-btn-icon btn-delete" title="Delete Slot" onClick={() => handleDelete(slot)}>
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a', marginTop: 2 }}>{getSubjectName(slot.subject_id)}</div>
                      <div style={{ fontSize: 11.5, color: '#475569' }}>
                        {getProgramName(slot.program_id)} • {getDivisionName(slot.division_id)}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                        {slot.teacher_name} • {slot.room}
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Time Slot</th>
                  <th>{programLabel} &amp; {divisionLabel}</th>
                  <th>Subject</th>
                  <th>Faculty</th>
                  <th>Room</th>
                  {(canEdit || canDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {paginatedRows.length === 0 ? (
                  <tr><td colSpan={7} className="erp-empty-cell">No timetable slots scheduled.</td></tr>
                ) : (
                  paginatedRows.map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.day}</strong></td>
                      <td><span className="erp-status-pill pill-blue">{row.time_slot}</span></td>
                      <td>{getProgramName(row.program_id)} • {getDivisionName(row.division_id)}</td>
                      <td><strong>{getSubjectName(row.subject_id)}</strong></td>
                      <td>{row.teacher_name}</td>
                      <td>{row.room}</td>
                      {(canEdit || canDelete) && (
                        <td>
                          <div className="erp-actions-group">
                            {canEdit && (
                              <button type="button" className="erp-btn-icon btn-edit" title="Edit Slot" onClick={() => openEdit(row)}>
                                <Edit3 size={14} />
                              </button>
                            )}
                            {canDelete && (
                              <button type="button" className="erp-btn-icon btn-delete" title="Delete Slot" onClick={() => handleDelete(row)}>
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination currentPage={safePage} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      )}
    </div>
  );
}
