import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, BookOpen, Building, Edit3, Layers, Plus, Power, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { showSuccess, showToast } from '../utils/swal';

export default function AcademicMastersModule({ initialSubTab = 'programs' }) {
  const {
    activeTenantId,
    activeInstitution,
    setInstitutions,
    academicYears,
    setAcademicYears,
    programs,
    setPrograms,
    divisions,
    setDivisions,
    subjects,
    setSubjects,
    users,
    students,
    setStudents,
    hasPermission,
  } = useApp();

  const [subTab, setSubTab] = useState(initialSubTab);
  const [pageView, setPageView] = useState('LIST'); // 'LIST' | 'SPLIT' | 'FORM' | 'BULK_GEN'
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const TAB_PERM_MAP = {
    programs: 'master_classes',
    divisions: 'master_sections',
    subjects: 'master_subjects',
    years: 'master_years',
    config: 'master_setup',
  };
  const currentPermKey = TAB_PERM_MAP[subTab] || 'master_classes';
  const canCreateTab = hasPermission(currentPermKey, 'create');
  const canEditTab = hasPermission(currentPermKey, 'edit');
  const canDeleteTab = hasPermission(currentPermKey, 'delete');

  const [modalType, setModalType] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({});

  const [bulkGenForm, setBulkGenForm] = useState({ program_id: '', count: 4, capacity: 40, prefix: 'Section' });

  const [splitProgramId, setSplitProgramId] = useState('');
  const [newCustomFieldLabel, setNewCustomFieldLabel] = useState('');

  useEffect(() => {
    setSubTab(initialSubTab);
    setPageView('LIST');
    setPage(1);
    setSearch('');
    setProgramFilter('');
  }, [initialSubTab]);

  const programLabel = activeInstitution?.program_label || 'Class';
  const divisionLabel = activeInstitution?.division_label || 'Section';

  const tenantPrograms = useMemo(() => programs.filter((p) => p.tenant_id === activeTenantId), [programs, activeTenantId]);
  const tenantDivisions = useMemo(() => divisions.filter((d) => d.tenant_id === activeTenantId), [divisions, activeTenantId]);
  const tenantSubjects = useMemo(() => subjects.filter((s) => s.tenant_id === activeTenantId), [subjects, activeTenantId]);
  const tenantYears = useMemo(() => academicYears.filter((y) => y.tenant_id === activeTenantId), [academicYears, activeTenantId]);
  const tenantTeachers = useMemo(
    () => users.filter((u) => u.tenant_id === activeTenantId && u.role === 'TEACHER' && u.is_active),
    [users, activeTenantId]
  );
  const tenantStudents = useMemo(() => students.filter((s) => s.tenant_id === activeTenantId), [students, activeTenantId]);

  const activeList = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = [];
    if (subTab === 'programs') list = tenantPrograms;
    else if (subTab === 'divisions') {
      list = tenantDivisions.filter((d) => !programFilter || d.program_id === programFilter);
    } else if (subTab === 'subjects') {
      list = tenantSubjects.filter((s) => !programFilter || s.program_id === programFilter);
    } else if (subTab === 'years') list = tenantYears;

    if (!q) return list;
    return list.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  }, [subTab, tenantPrograms, tenantDivisions, tenantSubjects, tenantYears, search, programFilter]);

  const { rows: paginatedRows, safePage } = paginateItems(activeList, page, pageSize);

  const openAdd = () => {
    setEditingItem(null);
    if (subTab === 'programs') {
      setForm({ code: '', name: '', stream: '', has_divisions: true, is_active: true });
      setModalType('program');
    } else if (subTab === 'divisions') {
      setForm({
        program_id: programFilter || tenantPrograms[0]?.id || '',
        name: '',
        room_no: '',
        class_teacher_id: '',
        capacity: 40,
        is_active: true,
      });
      setModalType('division');
    } else if (subTab === 'subjects') {
      setForm({ code: '', name: '', program_id: programFilter || tenantPrograms[0]?.id || '', is_active: true });
      setModalType('subject');
    } else if (subTab === 'years') {
      setForm({ name: '2027-28', start_date: '2027-04-01', end_date: '2028-03-31', is_current: false, is_active: true });
      setModalType('year');
    }
    setPageView('FORM');
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({ ...item });
    setModalType(
      subTab === 'programs' ? 'program' : subTab === 'divisions' ? 'division' : subTab === 'subjects' ? 'subject' : 'year'
    );
    setPageView('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    const record = { ...form, tenant_id: activeTenantId };
    if (modalType === 'program') {
      if (editingItem) {
        setPrograms((prev) => prev.map((p) => (p.id === editingItem.id ? { ...p, ...record } : p)));
      } else {
        const newProgId = `PRG-${Date.now()}`;
        setPrograms((prev) => [{ ...record, id: newProgId }, ...prev]);
        // If single-section/no-split class, auto-create its single default batch so admissions work seamlessly
        if (!record.has_divisions) {
          setDivisions((prev) => [
            { id: `DIV-${Date.now()}`, tenant_id: activeTenantId, program_id: newProgId, name: 'Default Batch', room_no: '', class_teacher_id: '', capacity: 45, is_active: true },
            ...prev,
          ]);
        }
      }
    } else if (modalType === 'division') {
      if (editingItem) setDivisions((prev) => prev.map((d) => (d.id === editingItem.id ? { ...d, ...record } : d)));
      else setDivisions((prev) => [{ ...record, id: `DIV-${Date.now()}` }, ...prev]);
    } else if (modalType === 'subject') {
      if (editingItem) setSubjects((prev) => prev.map((s) => (s.id === editingItem.id ? { ...s, ...record } : s)));
      else setSubjects((prev) => [{ ...record, id: `SUB-${Date.now()}` }, ...prev]);
    } else if (modalType === 'year') {
      if (editingItem) setAcademicYears((prev) => prev.map((y) => (y.id === editingItem.id ? { ...y, ...record } : y)));
      else setAcademicYears((prev) => [{ ...record, id: `AY-${Date.now()}` }, ...prev]);
    }
    showSuccess('Master Saved', 'Dropdowns and academic structure updated.');
    setModalType(null);
    setPageView('LIST');
  };

  const handleBulkGenerateSections = (e) => {
    e.preventDefault();
    const progId = bulkGenForm.program_id || tenantPrograms[0]?.id;
    if (!progId) return;
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const existingNames = tenantDivisions
      .filter((d) => d.program_id === progId)
      .map((d) => d.name.toLowerCase());

    const created = [];
    for (let i = 0; i < Number(bulkGenForm.count); i += 1) {
      const label = `${bulkGenForm.prefix} ${letters[i] || i + 1}`;
      if (!existingNames.includes(label.toLowerCase())) {
        created.push({
          id: `DIV-${Date.now()}-${i}`,
          tenant_id: activeTenantId,
          program_id: progId,
          name: label,
          room_no: `Room ${101 + i}`,
          class_teacher_id: '',
          capacity: Number(bulkGenForm.capacity) || 40,
          is_active: true,
        });
      }
    }
    if (created.length > 0) {
      setDivisions((prev) => [...created, ...prev]);
      setPrograms((prev) => prev.map((p) => (p.id === progId ? { ...p, has_divisions: true } : p)));
      showSuccess('Sections Generated', `Created ${created.length} new ${divisionLabel.toLowerCase()}(s).`);
    } else {
      showToast('Sections already exist for this class', 'warning');
    }
    setPageView('LIST');
  };

  const moveStudentDivision = (studentId, nextDivisionId) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, division_id: nextDivisionId } : s))
    );
    showToast('Student moved to new section');
  };

  const autoBalanceStudents = (progId) => {
    const classStudents = tenantStudents.filter((s) => s.program_id === progId);
    const classDivs = tenantDivisions.filter((d) => d.program_id === progId && d.is_active);
    if (classDivs.length === 0 || classStudents.length === 0) return;

    const updates = new Map();
    classStudents.forEach((stu, idx) => {
      const targetDiv = classDivs[idx % classDivs.length];
      updates.set(stu.id, targetDiv.id);
    });
    setStudents((prev) =>
      prev.map((s) => (updates.has(s.id) ? { ...s, division_id: updates.get(s.id) } : s))
    );
    showSuccess('Students Auto-Divided', `Balanced ${classStudents.length} students evenly across ${classDivs.length} ${divisionLabel.toLowerCase()}s.`);
  };

  const toggleActive = (setter, item) => {
    setter((prev) => prev.map((row) => (row.id === item.id ? { ...row, is_active: !row.is_active } : row)));
    showToast(`${item.name} ${item.is_active ? 'Deactivated' : 'Activated'}`);
  };

  const saveInstitutionConfig = (e) => {
    e.preventDefault();
    const formEl = new FormData(e.target);
    setInstitutions((prev) =>
      prev.map((inst) =>
        inst.id === activeTenantId
          ? {
              ...inst,
              institution_type: formEl.get('institution_type'),
              program_label: formEl.get('program_label'),
              division_label: formEl.get('division_label'),
              city: formEl.get('city'),
              phone: formEl.get('phone'),
              grading_mode: formEl.get('grading_mode') || 'BOTH',
              max_image_mb: Number(formEl.get('max_image_mb') || 1),
              max_video_mb: Number(formEl.get('max_video_mb') || 2),
              service_charge_pct: Number(formEl.get('service_charge_pct') ?? 2),
              speed_limit_kmh: Number(formEl.get('speed_limit_kmh') || 80),
              delete_pin: String(formEl.get('delete_pin') || '1234').trim() || '1234',
            }
          : inst
      )
    );
    showSuccess('Institution Setup Saved');
  };

  const addCustomStudentField = () => {
    const label = newCustomFieldLabel.trim();
    if (!label) return;
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    setInstitutions((prev) =>
      prev.map((inst) => {
        if (inst.id !== activeTenantId) return inst;
        const curr = inst.custom_student_fields || [];
        if (curr.some((f) => f.key === key)) return inst;
        return { ...inst, custom_student_fields: [...curr, { key, label }] };
      })
    );
    setNewCustomFieldLabel('');
    showToast(`Added custom student field "${label}"`, 'success');
  };

  const removeCustomStudentField = (key) => {
    setInstitutions((prev) =>
      prev.map((inst) =>
        inst.id === activeTenantId
          ? { ...inst, custom_student_fields: (inst.custom_student_fields || []).filter((f) => f.key !== key) }
          : inst
      )
    );
  };

  const getProgramName = (id) => tenantPrograms.find((p) => p.id === id)?.name || '-';
  const getTeacherName = (id) => tenantTeachers.find((t) => t.id === id)?.name || 'Unassigned';

  if (pageView === 'FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setPageView('LIST')}>
              <ArrowLeft size={14} /> Back
            </button>
            <h2 className="erp-card-title">
              {editingItem ? `Edit ${modalType || 'Master'}` : `Add New ${modalType || 'Master'}`}
            </h2>
          </div>
          <button type="submit" form="academic-master-form" className="erp-btn-primary">
            <Save size={15} /> Save
          </button>
        </div>

        <form id="academic-master-form" onSubmit={handleSave} className="erp-form-grid">
          {(modalType === 'program' || modalType === 'subject') && (
            <div className="erp-form-group"><label className="erp-form-label">Code *</label><input className="erp-form-input" required value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
          )}
          <div className="erp-form-group"><label className="erp-form-label">Name *</label><input className="erp-form-input" required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          {modalType === 'program' && (
            <>
              <div className="erp-form-group"><label className="erp-form-label">Stream / Wing</label><input className="erp-form-input" value={form.stream || ''} onChange={(e) => setForm({ ...form, stream: e.target.value })} /></div>
              <div className="erp-form-group" style={{ justifyContent: 'center' }}>
                <label className="erp-switch" style={{ marginTop: 18 }}>
                  <input type="checkbox" checked={form.has_divisions !== false} onChange={(e) => setForm({ ...form, has_divisions: e.target.checked })} />
                  <span style={{ fontSize: 13, fontWeight: 600 }}>Divide into multiple {divisionLabel}s (A, B, C...)</span>
                </label>
              </div>
            </>
          )}
          {(modalType === 'division' || modalType === 'subject') && (
            <div className="erp-form-group">
              <label className="erp-form-label">{programLabel} *</label>
              <SearchableSelect options={tenantPrograms.filter((p) => p.is_active).map((p) => ({ value: p.id, label: p.name }))} value={form.program_id || ''} onChange={(val) => setForm({ ...form, program_id: val })} />
            </div>
          )}
          {modalType === 'division' && (
            <>
              <div className="erp-form-group"><label className="erp-form-label">Seat Capacity</label><input type="number" className="erp-form-input" value={form.capacity || 40} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} /></div>
              <div className="erp-form-group"><label className="erp-form-label">Room No</label><input className="erp-form-input" value={form.room_no || ''} onChange={(e) => setForm({ ...form, room_no: e.target.value })} /></div>
              <div className="erp-form-group">
                <label className="erp-form-label">Class Teacher / Coordinator</label>
                <SearchableSelect options={[{ value: '', label: 'Unassigned' }, ...tenantTeachers.map((t) => ({ value: t.id, label: t.name }))]} value={form.class_teacher_id || ''} onChange={(val) => setForm({ ...form, class_teacher_id: val })} />
              </div>
            </>
          )}
          {modalType === 'year' && (
            <>
              <div className="erp-form-group"><label className="erp-form-label">Start Date</label><input type="date" className="erp-form-input" value={form.start_date || ''} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
              <div className="erp-form-group"><label className="erp-form-label">End Date</label><input type="date" className="erp-form-input" value={form.end_date || ''} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
            </>
          )}
        </form>
      </div>
    );
  }

  if (pageView === 'BULK_GEN') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setPageView('LIST')}>
              <ArrowLeft size={14} /> Back to {divisionLabel}s
            </button>
            <h2 className="erp-card-title">Bulk Generate {divisionLabel}s (A, B, C...)</h2>
          </div>
          <button type="submit" form="bulk-gen-form" className="erp-btn-primary">
            <Layers size={15} /> Generate {divisionLabel}s
          </button>
        </div>

        <form id="bulk-gen-form" onSubmit={handleBulkGenerateSections} className="erp-form-grid">
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="erp-form-label">Select {programLabel} *</label>
            <SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={bulkGenForm.program_id} onChange={(val) => setBulkGenForm({ ...bulkGenForm, program_id: val })} />
          </div>
          <div className="erp-form-group"><label className="erp-form-label">How many {divisionLabel}s? (e.g. 4 = A..D)</label><input type="number" min={1} max={10} className="erp-form-input" value={bulkGenForm.count} onChange={(e) => setBulkGenForm({ ...bulkGenForm, count: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Seat Capacity Each</label><input type="number" min={10} className="erp-form-input" value={bulkGenForm.capacity} onChange={(e) => setBulkGenForm({ ...bulkGenForm, capacity: Number(e.target.value) })} /></div>
        </form>
      </div>
    );
  }

  // FULL-PAGE STUDENT DIVISION / SECTION SPLITTER VIEW (No cramped popup)
  if (pageView === 'SPLIT') {
    const classDivs = tenantDivisions.filter((d) => d.program_id === splitProgramId && d.is_active);
    const classStudents = tenantStudents.filter((s) => s.program_id === splitProgramId);

    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setPageView('LIST')}>
              <ArrowLeft size={14} /> Back to {programLabel}s
            </button>
            <h2 className="erp-card-title">Divide Students Across {divisionLabel}s</h2>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ minWidth: 210 }}>
              <SearchableSelect
                options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))}
                value={splitProgramId}
                onChange={setSplitProgramId}
              />
            </div>
            <button type="button" className="erp-btn-primary" onClick={() => autoBalanceStudents(splitProgramId)}>
              <ArrowLeftRight size={14} /> Auto-Balance Evenly
            </button>
          </div>
        </div>

        <div className="erp-table-responsive">
          <table className="erp-table">
            <thead>
              <tr><th>Roll / Admission</th><th>Student Name</th><th>Current {divisionLabel}</th><th>Move To {divisionLabel}</th></tr>
            </thead>
            <tbody>
              {classStudents.length === 0 ? (
                <tr><td colSpan={4} className="erp-empty-cell">No students enrolled in this {programLabel.toLowerCase()}.</td></tr>
              ) : (
                classStudents.map((stu) => {
                  const currDiv = classDivs.find((d) => d.id === stu.division_id);
                  return (
                    <tr key={stu.id}>
                      <td><code>{stu.roll_no}</code></td>
                      <td><strong>{stu.full_name}</strong></td>
                      <td><span className="erp-status-pill pill-blue">{currDiv?.name || 'Unassigned'}</span></td>
                      <td style={{ minWidth: 210 }}>
                        <SearchableSelect
                          options={classDivs.map((d) => ({ value: d.id, label: d.name }))}
                          value={stu.division_id}
                          onChange={(val) => moveStudentDivision(stu.id, val)}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <div>
          <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={18} color="#0284c7" />
            Academic Master — {activeInstitution?.name}
          </h2>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
            Supports both single-batch classes and multi-section large schools (Class 1-A, 1-B, 1-C...) with seat capacity &amp; student splitting.
          </div>
        </div>
      </div>

      <div className="erp-tabs">
        {hasPermission('master_classes', 'view') && (
          <button type="button" className={`erp-tab-btn ${subTab === 'programs' ? 'active' : ''}`} onClick={() => { setSubTab('programs'); setPage(1); setSearch(''); setProgramFilter(''); }}>
            {programLabel}s ({tenantPrograms.length})
          </button>
        )}
        {hasPermission('master_sections', 'view') && (
          <button type="button" className={`erp-tab-btn ${subTab === 'divisions' ? 'active' : ''}`} onClick={() => { setSubTab('divisions'); setPage(1); setSearch(''); }}>
            {divisionLabel}s &amp; Capacity ({tenantDivisions.length})
          </button>
        )}
        {hasPermission('master_subjects', 'view') && (
          <button type="button" className={`erp-tab-btn ${subTab === 'subjects' ? 'active' : ''}`} onClick={() => { setSubTab('subjects'); setPage(1); setSearch(''); }}>
            Subjects ({tenantSubjects.length})
          </button>
        )}
        {hasPermission('master_years', 'view') && (
          <button type="button" className={`erp-tab-btn ${subTab === 'years' ? 'active' : ''}`} onClick={() => { setSubTab('years'); setPage(1); setSearch(''); }}>
            Academic Years ({tenantYears.length})
          </button>
        )}
        {hasPermission('master_setup', 'view') && (
          <button type="button" className={`erp-tab-btn ${subTab === 'config' ? 'active' : ''}`} onClick={() => setSubTab('config')}>
            Institution Setup
          </button>
        )}
      </div>

      {subTab === 'config' ? (
        <form onSubmit={saveInstitutionConfig} className="erp-form-grid" style={{ maxWidth: 720 }}>
          <div className="erp-form-group">
            <label className="erp-form-label">Institution Mode</label>
            <select name="institution_type" className="erp-form-select" defaultValue={activeInstitution?.institution_type || 'SCHOOL'}>
              <option value="SCHOOL">School (Classes 1–12 &amp; Sections)</option>
              <option value="COLLEGE">College (Degrees / Courses &amp; Semesters)</option>
              <option value="BOTH">Integrated School + College</option>
            </select>
          </div>
          <div className="erp-form-group"><label className="erp-form-label">Primary Grouping Label</label><input name="program_label" className="erp-form-input" defaultValue={activeInstitution?.program_label || 'Class'} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Sub-Grouping Label</label><input name="division_label" className="erp-form-input" defaultValue={activeInstitution?.division_label || 'Section'} /></div>
          <div className="erp-form-group"><label className="erp-form-label">City</label><input name="city" className="erp-form-input" defaultValue={activeInstitution?.city || ''} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Official Phone</label><input name="phone" className="erp-form-input" defaultValue={activeInstitution?.phone || ''} /></div>
          <div className="erp-form-group">
            <label className="erp-form-label">Report Card Grading Format</label>
            <select name="grading_mode" className="erp-form-select" defaultValue={activeInstitution?.grading_mode || 'BOTH'}>
              <option value="BOTH">Both Percentage &amp; Grades (Default)</option>
              <option value="PERCENTAGE">Percentage Only (%)</option>
              <option value="GRADE">Grades Only (A+ to F)</option>
            </select>
          </div>
          <div className="erp-form-group"><label className="erp-form-label">Max Image Upload (MB)</label><input name="max_image_mb" type="number" min={1} max={10} className="erp-form-input" defaultValue={activeInstitution?.max_image_mb ?? 1} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Max Video / Audio Upload (MB)</label><input name="max_video_mb" type="number" min={1} max={25} className="erp-form-input" defaultValue={activeInstitution?.max_video_mb ?? 2} /></div>
          <div className="erp-form-group"><label className="erp-form-label">App Online Fee Service Charge (%)</label><input name="service_charge_pct" type="number" step="0.5" min={0} max={10} className="erp-form-input" defaultValue={activeInstitution?.service_charge_pct ?? 2} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Bus Speed Limit Alert (km/h)</label><input name="speed_limit_kmh" type="number" min={30} max={120} className="erp-form-input" defaultValue={activeInstitution?.speed_limit_kmh ?? 80} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Delete Verification PIN</label><input name="delete_pin" maxLength={8} className="erp-form-input" defaultValue={activeInstitution?.delete_pin || '1234'} /></div>

          <div style={{ gridColumn: '1 / -1', marginTop: 8, padding: 14, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>Dynamic Custom Student Admission Fields</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              {(activeInstitution?.custom_student_fields || []).map((cf) => (
                <span key={cf.key} className="erp-status-pill pill-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {cf.label}
                  <button type="button" onClick={() => removeCustomStudentField(cf.key)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#dc2626', fontWeight: 800 }}>×</button>
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="erp-form-input"
                placeholder="Add new field (e.g. Ration Card No, Mother Tongue)..."
                value={newCustomFieldLabel}
                onChange={(e) => setNewCustomFieldLabel(e.target.value)}
              />
              <button type="button" className="erp-btn-secondary" onClick={addCustomStudentField}>
                <Plus size={14} /> Add Field
              </button>
            </div>
          </div>

          <div style={{ gridColumn: '1 / -1', marginTop: 6 }}>
            <button type="submit" className="erp-btn-primary"><Building size={15} /> Save Setup</button>
          </div>
        </form>
      ) : (
        <>
          <DataToolbar
            searchValue={search}
            onSearchChange={(val) => { setSearch(val); setPage(1); }}
            searchPlaceholder={`Search ${subTab}...`}
            extraFilters={
              (subTab === 'divisions' || subTab === 'subjects') && (
                <div style={{ minWidth: 190 }}>
                  <SearchableSelect
                    options={[{ value: '', label: `All ${programLabel}s` }, ...tenantPrograms.map((p) => ({ value: p.id, label: p.name }))]}
                    value={programFilter}
                    onChange={(val) => { setProgramFilter(val); setPage(1); }}
                  />
                </div>
              )
            }
            rightSlot={
              subTab === 'divisions' && (canCreateTab || canEditTab) ? (
                <>
                  {canCreateTab && (
                    <button
                      type="button"
                      className="erp-btn-secondary"
                      onClick={() => {
                        setBulkGenForm({ program_id: programFilter || tenantPrograms[0]?.id || '', count: 4, capacity: 40, prefix: divisionLabel });
                        setPageView('BULK_GEN');
                      }}
                    >
                      <Layers size={14} /> Bulk Generate {divisionLabel}s
                    </button>
                  )}
                  {canEditTab && (
                    <button
                      type="button"
                      className="erp-btn-secondary"
                      onClick={() => {
                        setSplitProgramId(programFilter || tenantPrograms[0]?.id || '');
                        setPageView('SPLIT');
                      }}
                    >
                      <ArrowLeftRight size={14} /> Divide Students
                    </button>
                  )}
                </>
              ) : null
            }
            actionLabel={canCreateTab ? `Add ${subTab === 'programs' ? programLabel : subTab === 'divisions' ? divisionLabel : subTab === 'subjects' ? 'Subject' : 'Year'}` : ''}
            onAction={canCreateTab ? openAdd : null}
          />

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  {subTab === 'programs' && (<><th>Code</th><th>{programLabel} Name</th><th>Structure &amp; Stream</th><th>Enrolled / Sections</th></>)}
                  {subTab === 'divisions' && (<><th>{programLabel}</th><th>{divisionLabel} &amp; Room</th><th>Class Teacher</th><th>Students / Capacity</th></>)}
                  {subTab === 'subjects' && (<><th>Subject Code</th><th>Subject Name</th><th>{programLabel}</th></>)}
                  {subTab === 'years' && (<><th>Academic Year</th><th>Start Date</th><th>End Date</th></>)}
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRows.length === 0 ? (
                  <tr><td colSpan={6} className="erp-empty-cell">No records found.</td></tr>
                ) : (
                  paginatedRows.map((item) => {
                    const progDivs = subTab === 'programs' ? tenantDivisions.filter((d) => d.program_id === item.id) : [];
                    const progStus = subTab === 'programs' ? tenantStudents.filter((s) => s.program_id === item.id) : [];
                    const divStus = subTab === 'divisions' ? tenantStudents.filter((s) => s.division_id === item.id) : [];
                    return (
                      <tr key={item.id} style={{ opacity: item.is_active ? 1 : 0.6 }}>
                        {subTab === 'programs' && (
                          <>
                            <td><code>{item.code}</code></td>
                            <td><strong>{item.name}</strong></td>
                            <td>
                              <span className={`erp-status-pill ${item.has_divisions !== false ? 'pill-blue' : 'pill-slate'}`}>
                                {item.has_divisions !== false ? `Multi-${divisionLabel}` : `Single Batch`}
                              </span>
                              <span style={{ marginLeft: 8, fontSize: 12, color: '#64748b' }}>{item.stream}</span>
                            </td>
                            <td>
                              <strong>{progStus.length}</strong> students •{' '}
                              <button
                                type="button"
                                onClick={() => { setProgramFilter(item.id); setSubTab('divisions'); setPage(1); }}
                                style={{ background: 'none', border: 'none', color: '#0284c7', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                              >
                                {progDivs.length} {divisionLabel}(s) →
                              </button>
                            </td>
                          </>
                        )}
                        {subTab === 'divisions' && (
                          <>
                            <td><strong>{getProgramName(item.program_id)}</strong></td>
                            <td>
                              <strong>{item.name}</strong>
                              <div style={{ fontSize: 11.5, color: '#64748b' }}>{item.room_no || 'Room TBD'}</div>
                            </td>
                            <td>{getTeacherName(item.class_teacher_id)}</td>
                            <td>
                              <span className={`erp-status-pill ${divStus.length >= item.capacity ? 'pill-red' : 'pill-teal'}`}>
                                {divStus.length} / {item.capacity} seats
                              </span>
                            </td>
                          </>
                        )}
                        {subTab === 'subjects' && (
                          <>
                            <td><code>{item.code}</code></td>
                            <td><strong>{item.name}</strong></td>
                            <td>{getProgramName(item.program_id)}</td>
                          </>
                        )}
                        {subTab === 'years' && (
                          <>
                            <td><strong>{item.name}</strong></td>
                            <td>{item.start_date}</td>
                            <td>{item.end_date}</td>
                          </>
                        )}
                        <td>
                          <span className={`erp-status-pill ${item.is_active ? 'pill-green' : 'pill-red'}`}>
                            {item.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <div className="erp-actions-group">
                            {subTab === 'programs' && canEditTab && (
                              <button
                                type="button"
                                className="erp-btn-icon btn-view"
                                title="Divide / Assign Students in Sections"
                                onClick={() => { setSplitProgramId(item.id); setPageView('SPLIT'); }}
                              >
                                <ArrowLeftRight size={14} />
                              </button>
                            )}
                            {canEditTab && (
                              <button type="button" className="erp-btn-icon btn-edit" onClick={() => openEdit(item)}><Edit3 size={14} /></button>
                            )}
                            {canDeleteTab && (
                              <button
                                type="button"
                                className={`erp-btn-icon ${item.is_active ? 'btn-delete' : 'btn-edit'}`}
                                onClick={() => toggleActive(subTab === 'programs' ? setPrograms : subTab === 'divisions' ? setDivisions : subTab === 'subjects' ? setSubjects : setAcademicYears, item)}
                              >
                                <Power size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <Pagination currentPage={safePage} totalItems={activeList.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      )}
    </div>
  );
}
