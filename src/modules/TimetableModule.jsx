import React, { useMemo, useState } from 'react';
import { ArrowLeft, Calendar, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { showSuccess } from '../utils/swal';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TimetableModule() {
  const { activeTenantId, activeInstitution, programs, divisions, subjects, timetable, setTimetable, hasPermission } = useApp();

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM'
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [form, setForm] = useState({ program_id: '', division_id: '', day: 'Monday', time_slot: '11:30 - 12:20', subject_id: '', teacher_name: '', room: 'Room 101' });

  const canEdit = hasPermission('timetable', 'create') || hasPermission('timetable', 'edit');
  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantDivisions = divisions.filter((d) => d.tenant_id === activeTenantId && d.is_active);
  const tenantSubjects = subjects.filter((s) => s.tenant_id === activeTenantId && s.is_active);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return timetable
      .filter((t) => t.tenant_id === activeTenantId)
      .filter((t) => !programFilter || t.program_id === programFilter)
      .filter((t) => {
        if (!q) return true;
        const subName = tenantSubjects.find((s) => s.id === t.subject_id)?.name || '';
        return t.day.toLowerCase().includes(q) || t.teacher_name.toLowerCase().includes(q) || subName.toLowerCase().includes(q) || t.room.toLowerCase().includes(q);
      });
  }, [timetable, activeTenantId, programFilter, search, tenantSubjects]);

  const { rows: paginatedRows, safePage } = paginateItems(filtered, page, pageSize);

  const openAdd = () => {
    const prog = tenantPrograms[0]?.id || '';
    const div = tenantDivisions.find((d) => d.program_id === prog)?.id || '';
    setForm({ program_id: prog, division_id: div, day: 'Monday', time_slot: '11:30 - 12:20', subject_id: tenantSubjects[0]?.id || '', teacher_name: 'Prof. Rajesh Kulkarni', room: 'Room 201' });
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    setTimetable((prev) => [{ ...form, id: `TT-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
    showSuccess('Timetable Slot Added');
    setViewMode('LIST');
  };

  if (viewMode === 'FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Timetable
            </button>
            <h2 className="erp-card-title">Add Timetable Lecture Slot</h2>
          </div>
          <button type="submit" form="tt-form" className="erp-btn-primary">
            <Save size={15} /> Save Slot
          </button>
        </div>

        <form id="tt-form" onSubmit={handleSave} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">{activeInstitution?.program_label || 'Class'} *</label><SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={form.program_id} onChange={(val) => { const div = tenantDivisions.find((d) => d.program_id === val)?.id || ''; setForm({ ...form, program_id: val, division_id: div }); }} /></div>
          <div className="erp-form-group"><label className="erp-form-label">{activeInstitution?.division_label || 'Section'} *</label><SearchableSelect options={tenantDivisions.filter((d) => d.program_id === form.program_id).map((d) => ({ value: d.id, label: d.name }))} value={form.division_id} onChange={(val) => setForm({ ...form, division_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Day *</label><SearchableSelect options={DAYS.map((d) => ({ value: d, label: d }))} value={form.day} onChange={(val) => setForm({ ...form, day: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Time Slot *</label><input className="erp-form-input" required value={form.time_slot} onChange={(e) => setForm({ ...form, time_slot: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Subject *</label><SearchableSelect options={tenantSubjects.map((s) => ({ value: s.id, label: s.name }))} value={form.subject_id} onChange={(val) => setForm({ ...form, subject_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Faculty Name *</label><input className="erp-form-input" required value={form.teacher_name} onChange={(e) => setForm({ ...form, teacher_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Room / Lab</label><input className="erp-form-input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={18} color="#0284c7" />
          Class &amp; Lecture Timetable
        </h2>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search day, subject, faculty, room..."
        extraFilters={
          <div style={{ minWidth: 200 }}>
            <SearchableSelect
              options={[{ value: '', label: `All ${activeInstitution?.program_label || 'Programs'}` }, ...tenantPrograms.map((p) => ({ value: p.id, label: p.name }))]}
              value={programFilter}
              onChange={(val) => { setProgramFilter(val); setPage(1); }}
            />
          </div>
        }
        actionLabel={canEdit ? 'Add Schedule Slot' : ''}
        onAction={canEdit ? openAdd : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Day</th>
              <th>Time Slot</th>
              <th>{activeInstitution?.program_label || 'Class'} / {activeInstitution?.division_label || 'Section'}</th>
              <th>Subject</th>
              <th>Faculty</th>
              <th>Room</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={6} className="erp-empty-cell">No timetable slots scheduled.</td></tr>
            ) : (
              paginatedRows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.day}</strong></td>
                  <td><span className="erp-status-pill pill-blue">{row.time_slot}</span></td>
                  <td>{(programs.find((p) => p.id === row.program_id)?.name || '-')} • {(divisions.find((d) => d.id === row.division_id)?.name || '-')}</td>
                  <td><strong>{subjects.find((s) => s.id === row.subject_id)?.name || '-'}</strong></td>
                  <td>{row.teacher_name}</td>
                  <td>{row.room}</td>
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
