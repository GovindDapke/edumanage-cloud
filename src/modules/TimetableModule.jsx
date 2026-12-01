import React, { useMemo, useState } from 'react';
import { ArrowLeft, Calendar, Download, Edit3, LayoutGrid, List, Save, Trash2 } from 'lucide-react';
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
    timetable,
    setTimetable,
    hasPermission,
  } = useApp();

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM'
  const [layoutMode, setLayoutMode] = useState('GRID'); // 'GRID' | 'TABLE'
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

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
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={18} color="#0284c7" />
          Weekly Class Timetable
        </h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
        actionLabel={canEdit ? 'Add Schedule Slot' : ''}
        onAction={canEdit ? openAdd : null}
      />

      {layoutMode === 'GRID' ? (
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
