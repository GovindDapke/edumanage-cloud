import React, { useMemo, useState } from 'react';
import { ArrowLeft, Edit3, Eye, GraduationCap, Printer, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { showSuccess } from '../utils/swal';

export default function StudentsModule() {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    students,
    setStudents,
    programs,
    divisions,
    getStatusOptions,
    hasPermission,
  } = useApp();

  const canCreate = hasPermission('students', 'create');
  const canEdit = hasPermission('students', 'edit');

  const [viewMode, setViewMode] = useState('LIST');
  const [editingId, setEditingId] = useState(null);
  const [viewStudent, setViewStudent] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [form, setForm] = useState({});

  const programLabel = activeInstitution?.program_label || 'Class / Course';
  const divisionLabel = activeInstitution?.division_label || 'Section / Semester';

  const tenantPrograms = useMemo(() => programs.filter((p) => p.tenant_id === activeTenantId && p.is_active), [programs, activeTenantId]);
  const tenantDivisions = useMemo(() => divisions.filter((d) => d.tenant_id === activeTenantId && d.is_active), [divisions, activeTenantId]);

  const studentStatuses = getStatusOptions(activeTenantId, 'STUDENT', true);
  const admissionStatuses = getStatusOptions(activeTenantId, 'ADMISSION', true);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const assignedDivs = currentUser?.assigned_division_ids || [];
    return students
      .filter((s) => s.tenant_id === activeTenantId)
      .filter((s) => {
        if (currentUser?.role === 'TEACHER' && assignedDivs.length > 0) {
          return assignedDivs.includes(s.division_id);
        }
        return true;
      })
      .filter((s) => {
        const matchQ =
          !q ||
          s.full_name.toLowerCase().includes(q) ||
          s.admission_no.toLowerCase().includes(q) ||
          s.roll_no.toLowerCase().includes(q) ||
          s.parent_name.toLowerCase().includes(q);
        const matchStatus = !statusFilter || s.status_code === statusFilter;
        const matchProg = !programFilter || s.program_id === programFilter;
        const matchDiv = !divisionFilter || s.division_id === divisionFilter;
        return matchQ && matchStatus && matchProg && matchDiv;
      });
  }, [students, activeTenantId, currentUser, search, statusFilter, programFilter, divisionFilter]);

  const { rows: paginatedRows, safePage } = paginateItems(filteredStudents, page, pageSize);

  const getProgramName = (id) => programs.find((p) => p.id === id)?.name || '-';
  const getDivisionName = (id) => divisions.find((d) => d.id === id)?.name || '-';

  const openNewAdmission = () => {
    const defaultProg = tenantPrograms[0]?.id || '';
    const defaultDiv = tenantDivisions.find((d) => d.program_id === defaultProg)?.id || '';
    setEditingId(null);
    setForm({
      full_name: '',
      admission_no: `${activeInstitution?.code?.split('-')[0] || 'STU'}-2026-${students.length + 101}`,
      roll_no: '',
      program_id: defaultProg,
      division_id: defaultDiv,
      parent_name: '',
      parent_phone: '',
      email: '',
      gender: 'Male',
      dob: '2011-01-01',
      admission_status: admissionStatuses[0]?.value || 'CONFIRMED',
      status_code: studentStatuses[0]?.value || 'ACTIVE',
    });
    setViewMode('FORM');
  };

  const openEdit = (stu) => {
    setEditingId(stu.id);
    setForm({ ...stu });
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (editingId) {
      setStudents((prev) => prev.map((s) => (s.id === editingId ? { ...s, ...form } : s)));
      showSuccess('Student Updated', `${form.full_name} saved.`);
    } else {
      setStudents((prev) => [{ ...form, id: `STU-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      showSuccess('Student Admitted', `${form.full_name} enrolled.`);
    }
    setViewMode('LIST');
  };

  if (viewMode === 'VIEW' && viewStudent) {
    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Students
            </button>
            <h2 className="erp-card-title">Student Profile &amp; ID Card — {viewStudent.full_name}</h2>
          </div>
          <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print Student ID Card
          </button>
        </div>

        <div className="receipt-sheet">
          <div className="receipt-header">
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{activeInstitution?.name}</h2>
              <div style={{ fontSize: 12.5, color: '#64748b' }}>
                {activeInstitution?.city}, {activeInstitution?.state} • STUDENT IDENTITY &amp; PROFILE
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <code style={{ fontSize: 14, fontWeight: 800, color: '#0284c7' }}>{viewStudent.admission_no}</code>
              <div style={{ marginTop: 4 }}><StatusBadge moduleKey="STUDENT" statusCode={viewStudent.status_code} /></div>
            </div>
          </div>

          <div className="receipt-meta-grid">
            <div><strong>Student Name:</strong> {viewStudent.full_name}</div>
            <div><strong>Roll No:</strong> {viewStudent.roll_no}</div>
            <div><strong>{programLabel}:</strong> {getProgramName(viewStudent.program_id)}</div>
            <div><strong>{divisionLabel}:</strong> {getDivisionName(viewStudent.division_id)}</div>
            <div><strong>Date of Birth:</strong> {viewStudent.dob}</div>
            <div><strong>Gender:</strong> {viewStudent.gender}</div>
            <div><strong>Parent / Guardian:</strong> {viewStudent.parent_name}</div>
            <div><strong>Parent WhatsApp:</strong> {viewStudent.parent_phone}</div>
            <div><strong>Email:</strong> {viewStudent.email}</div>
            <div><strong>Admission Status:</strong> <StatusBadge moduleKey="ADMISSION" statusCode={viewStudent.admission_status} /></div>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'FORM') {
    const availableDivisions = tenantDivisions.filter((d) => d.program_id === form.program_id);
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to List
            </button>
            <h2 className="erp-card-title">{editingId ? `Edit Student — ${form.full_name}` : 'New Student Admission'}</h2>
          </div>
          <button type="submit" form="student-full-form" className="erp-btn-primary">
            <Save size={15} /> {editingId ? 'Update Student' : 'Save Admission'}
          </button>
        </div>

        <form id="student-full-form" onSubmit={handleSave} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Student Full Name *</label><input className="erp-form-input" required value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Admission No *</label><input className="erp-form-input" required value={form.admission_no || ''} onChange={(e) => setForm({ ...form, admission_no: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Roll No *</label><input className="erp-form-input" required value={form.roll_no || ''} onChange={(e) => setForm({ ...form, roll_no: e.target.value })} /></div>
          <div className="erp-form-group">
            <label className="erp-form-label">{programLabel} *</label>
            <SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={form.program_id || ''} onChange={(val) => { const firstDiv = tenantDivisions.find((d) => d.program_id === val)?.id || ''; setForm({ ...form, program_id: val, division_id: firstDiv }); }} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">{divisionLabel} *</label>
            <SearchableSelect options={availableDivisions.map((d) => ({ value: d.id, label: d.name }))} value={form.division_id || ''} onChange={(val) => setForm({ ...form, division_id: val })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Gender</label>
            <SearchableSelect options={[{ value: 'Male', label: 'Male' }, { value: 'Female', label: 'Female' }]} value={form.gender || 'Male'} onChange={(val) => setForm({ ...form, gender: val })} />
          </div>
          <div className="erp-form-group"><label className="erp-form-label">Date of Birth</label><input type="date" className="erp-form-input" value={form.dob || ''} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Student Email</label><input type="email" className="erp-form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Parent Name *</label><input className="erp-form-input" required value={form.parent_name || ''} onChange={(e) => setForm({ ...form, parent_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Parent WhatsApp / Phone *</label><input className="erp-form-input" required value={form.parent_phone || ''} onChange={(e) => setForm({ ...form, parent_phone: e.target.value })} /></div>
          <div className="erp-form-group">
            <label className="erp-form-label">Admission Status (Master)</label>
            <SearchableSelect options={admissionStatuses} value={form.admission_status || ''} onChange={(val) => setForm({ ...form, admission_status: val })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Student Status (Master)</label>
            <SearchableSelect options={studentStatuses} value={form.status_code || ''} onChange={(val) => setForm({ ...form, status_code: val })} />
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <GraduationCap size={18} color="#0284c7" />
          Student Admissions &amp; Directory
        </h2>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search student, admission no, parent..."
        statusOptions={studentStatuses}
        statusValue={statusFilter}
        onStatusChange={(val) => { setStatusFilter(val); setPage(1); }}
        statusPlaceholder="All Student Statuses"
        extraFilters={
          <>
            <div style={{ minWidth: 180 }}>
              <SearchableSelect
                options={[{ value: '', label: `All ${programLabel}s` }, ...tenantPrograms.map((p) => ({ value: p.id, label: p.name }))]}
                value={programFilter}
                onChange={(val) => { setProgramFilter(val); setDivisionFilter(''); setPage(1); }}
              />
            </div>
            <div style={{ minWidth: 180 }}>
              <SearchableSelect
                options={[
                  { value: '', label: `All ${divisionLabel}s` },
                  ...tenantDivisions
                    .filter((d) => !programFilter || d.program_id === programFilter)
                    .map((d) => ({ value: d.id, label: d.name })),
                ]}
                value={divisionFilter}
                onChange={(val) => { setDivisionFilter(val); setPage(1); }}
              />
            </div>
          </>
        }
        actionLabel={canCreate ? 'New Admission' : ''}
        onAction={canCreate ? openNewAdmission : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Admission No</th>
              <th>Roll No</th>
              <th>Student Name</th>
              <th>{programLabel}</th>
              <th>{divisionLabel}</th>
              <th>Parent</th>
              <th>Phone</th>
              <th>Admission</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={10} className="erp-empty-cell">No students match your filters.</td></tr>
            ) : (
              paginatedRows.map((stu) => (
                <tr key={stu.id}>
                  <td><code style={{ fontWeight: 700, color: '#0284c7' }}>{stu.admission_no}</code></td>
                  <td>{stu.roll_no}</td>
                  <td><strong>{stu.full_name}</strong></td>
                  <td>{getProgramName(stu.program_id)}</td>
                  <td>{getDivisionName(stu.division_id)}</td>
                  <td>{stu.parent_name}</td>
                  <td style={{ color: '#059669', fontWeight: 600 }}>{stu.parent_phone}</td>
                  <td><StatusBadge moduleKey="ADMISSION" statusCode={stu.admission_status} /></td>
                  <td><StatusBadge moduleKey="STUDENT" statusCode={stu.status_code} /></td>
                  <td>
                    <div className="erp-actions-group">
                      <button
                        type="button"
                        className="erp-btn-icon btn-view"
                        title="View Profile & ID Card"
                        onClick={() => {
                          setViewStudent(stu);
                          setViewMode('VIEW');
                        }}
                      >
                        <Eye size={14} />
                      </button>
                      {canEdit && (
                        <button type="button" className="erp-btn-icon btn-edit" onClick={() => openEdit(stu)}><Edit3 size={14} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={safePage} totalItems={filteredStudents.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
