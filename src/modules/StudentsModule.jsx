import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileCheck,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Printer,
  Save,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EXAM_TYPES } from '../data/seedData';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { downloadExcelTemplate, exportToExcel, parseExcelFile } from '../utils/excel';
import { confirmAction, confirmPinDelete, showError, showSuccess, showToast } from '../utils/swal';

const DOC_CHECKLIST_ITEMS = [
  { key: 'birth_cert', label: 'Birth Certificate' },
  { key: 'id_proof', label: 'Aadhaar ID Proof' },
  { key: 'marksheet', label: 'Previous Marksheet' },
  { key: 'previous_tc', label: 'Previous TC' },
];

export default function StudentsModule() {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    students,
    setStudents,
    programs,
    divisions,
    subjects,
    fees,
    attendance,
    examMarks,
    historicalMarks,
    setHistoricalMarks,
    getStatusOptions,
    hasPermission,
    logActivity,
    moveToRecycleBin,
  } = useApp();

  const canCreate = hasPermission('students', 'create');
  const canEdit = hasPermission('students', 'edit');
  const canDelete = hasPermission('students', 'delete');
  const fileInputRef = useRef(null);

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM' | 'VIEW' | 'BONAFIDE' | 'IMPORT' | 'PROMOTE' | 'BATCH_ID_CARDS'
  const [idCardTemplate, setIdCardTemplate] = useState('CLASSIC_BLUE');
  const [selectedIds, setSelectedIds] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [viewStudent, setViewStudent] = useState(null);
  const [studentExamTypeFilter, setStudentExamTypeFilter] = useState('');
  const [promoteConfig, setPromoteConfig] = useState({ from_program_id: '', to_program_id: '', to_division_id: '' });
  const [selectedPromoteIds, setSelectedPromoteIds] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [form, setForm] = useState({});

  const [importFileName, setImportFileName] = useState('');
  const [importPreview, setImportPreview] = useState([]);

  const programLabel = activeInstitution?.program_label || 'Class';
  const divisionLabel = activeInstitution?.division_label || 'Section';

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
  const getSubjectName = (id) => subjects.find((s) => s.id === id)?.name || id;

  const openNewAdmission = () => {
    const tenantCount = students.filter((s) => s.tenant_id === activeTenantId).length;
    if (activeInstitution?.max_students && tenantCount >= activeInstitution.max_students) {
      showError(
        'Plan Capacity Reached',
        `${activeInstitution.name} has reached its ${activeInstitution.plan} limit of ${activeInstitution.max_students} students. Upgrade plan in Super Admin.`
      );
      return;
    }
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
      photo_url: '',
      docs_verified: { birth_cert: true, id_proof: true, marksheet: false, previous_tc: false },
      admission_status: admissionStatuses[0]?.value || 'CONFIRMED',
      status_code: studentStatuses[0]?.value || 'ACTIVE',
    });
    setViewMode('FORM');
  };

  const openEdit = (stu) => {
    setEditingId(stu.id);
    setForm({
      docs_verified: { birth_cert: true, id_proof: true, marksheet: true, previous_tc: false },
      ...stu,
    });
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (editingId) {
      setStudents((prev) => prev.map((s) => (s.id === editingId ? { ...s, ...form } : s)));
      logActivity('Students', 'Student Updated', `${form.full_name} (${form.admission_no})`);
      showSuccess('Student Updated', `${form.full_name} saved.`);
    } else {
      setStudents((prev) => [{ ...form, id: `STU-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      logActivity('Students', 'Student Admitted', `${form.full_name} (${form.admission_no})`);
      showSuccess('Student Admitted', `${form.full_name} enrolled.`);
    }
    setViewMode('LIST');
  };

  const handleDeleteStudent = async (stu) => {
    const ok = await confirmPinDelete(`Delete ${stu.full_name} (${stu.admission_no})?`, activeInstitution?.delete_pin || '1234');
    if (!ok) return;
    moveToRecycleBin('Student', `${stu.full_name} (${stu.admission_no})`, stu);
    setStudents((prev) => prev.filter((s) => s.id !== stu.id));
    showToast(`${stu.full_name} moved to 15-day Recycle Bin`, 'warning');
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, photo_url: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const issueStudentTc = (stu) => {
    const nextCode = studentStatuses.some((s) => s.value === 'TC_ISSUED')
      ? 'TC_ISSUED'
      : studentStatuses.some((s) => s.value === 'ALUMNI')
      ? 'ALUMNI'
      : 'INACTIVE';
    const updated = { ...stu, status_code: nextCode, tc_issued_on: new Date().toISOString().slice(0, 10) };
    setStudents((prev) => prev.map((s) => (s.id === stu.id ? updated : s)));
    setViewStudent(updated);
    showSuccess('Transfer Certificate Issued', `${stu.full_name} marked as ${nextCode}.`);
  };

  const handleExportExcel = () => {
    if (filteredStudents.length === 0) {
      showError('No Students', 'No matching student records to export.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    exportToExcel({
      filename: `${activeInstitution?.code || activeTenantId}_Students_${today}.xlsx`,
      sheetName: 'Students',
      columns: [
        { header: 'Admission No', key: 'admission_no' },
        { header: 'Roll No', key: 'roll_no' },
        { header: 'Full Name', key: 'full_name' },
        { header: programLabel, get: (s) => getProgramName(s.program_id) },
        { header: divisionLabel, get: (s) => getDivisionName(s.division_id) },
        { header: 'Gender', key: 'gender' },
        { header: 'DOB', key: 'dob' },
        { header: 'Email', key: 'email' },
        { header: 'Parent Name', key: 'parent_name' },
        { header: 'Parent Phone', key: 'parent_phone' },
        { header: 'Admission Status', key: 'admission_status' },
        { header: 'Student Status', key: 'status_code' },
      ],
      rows: filteredStudents,
    });
    showSuccess('Excel Exported', `Downloaded ${filteredStudents.length} student records.`);
  };

  const handleDownloadTemplate = () => {
    const sampleProg = tenantPrograms[0];
    const sampleDiv = tenantDivisions.find((d) => d.program_id === sampleProg?.id) || tenantDivisions[0];
    const prefix = activeInstitution?.code?.split('-')[0] || 'STU';
    downloadExcelTemplate({
      filename: `${prefix}_Students_Import_Template.xlsx`,
      sheetName: 'Students_Template',
      columns: [
        { header: 'admission_no', key: 'admission_no' },
        { header: 'roll_no', key: 'roll_no' },
        { header: 'full_name', key: 'full_name' },
        { header: 'class_name', key: 'class_name' },
        { header: 'section_name', key: 'section_name' },
        { header: 'gender', key: 'gender' },
        { header: 'dob', key: 'dob' },
        { header: 'email', key: 'email' },
        { header: 'parent_name', key: 'parent_name' },
        { header: 'parent_phone', key: 'parent_phone' },
        { header: 'admission_status', key: 'admission_status' },
        { header: 'status_code', key: 'status_code' },
      ],
      sampleRows: [
        {
          admission_no: `${prefix}-2026-901`,
          roll_no: '45',
          full_name: 'Riya Deshpande',
          class_name: sampleProg?.name || 'Class 10',
          section_name: sampleDiv?.name || 'Section A',
          gender: 'Female',
          dob: '2011-05-14',
          email: 'riya.d@school.edu',
          parent_name: 'Suresh Deshpande',
          parent_phone: '+91 98220 44551',
          admission_status: admissionStatuses[0]?.value || 'CONFIRMED',
          status_code: studentStatuses[0]?.value || 'ACTIVE',
        },
        {
          admission_no: `${prefix}-2026-902`,
          roll_no: '46',
          full_name: 'Kabir Malhotra',
          class_name: sampleProg?.name || 'Class 10',
          section_name: sampleDiv?.name || 'Section A',
          gender: 'Male',
          dob: '2011-08-22',
          email: 'kabir.m@school.edu',
          parent_name: 'Vikas Malhotra',
          parent_phone: '+91 98220 44552',
          admission_status: admissionStatuses[0]?.value || 'CONFIRMED',
          status_code: studentStatuses[0]?.value || 'ACTIVE',
        },
      ],
    });
    showSuccess('Template Downloaded', 'Fill rows and upload the Excel file back to import.');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const { rows } = await parseExcelFile(file);
      if (rows.length === 0) {
        showError('Empty File', 'No data rows found in the uploaded spreadsheet.');
        return;
      }
      const existingAdmSet = new Set(
        students
          .filter((s) => s.tenant_id === activeTenantId)
          .map((s) => s.admission_no.trim().toLowerCase())
      );
      const seenBatch = new Set();

      const parsed = rows.map((r) => {
        const admNo = r.admission_no || r.adm_no || '';
        const rollNo = r.roll_no || r.roll || '';
        const fullName = r.full_name || r.student_name || r.name || '';
        const classKey = (r.class_name || r.class || r.course || r.program || '').toLowerCase();
        const sectionKey = (r.section_name || r.section || r.semester || r.division || '').toLowerCase();
        const parentName = r.parent_name || r.guardian_name || r.parent || '';
        const parentPhone = r.parent_phone || r.phone || r.mobile || r.whatsapp || '';

        const matchedProg =
          tenantPrograms.find(
            (p) => p.name.toLowerCase() === classKey || p.code.toLowerCase() === classKey
          ) || tenantPrograms[0];
        const progDivisions = tenantDivisions.filter((d) => d.program_id === matchedProg?.id);
        const matchedDiv =
          progDivisions.find((d) => d.name.toLowerCase() === sectionKey) || progDivisions[0];

        const errors = [];
        if (!admNo) errors.push('Missing Admission No');
        if (!fullName) errors.push('Missing Student Name');
        if (!matchedProg) errors.push(`Unknown ${programLabel}`);
        if (admNo && existingAdmSet.has(admNo.toLowerCase())) errors.push('Already exists');
        if (admNo && seenBatch.has(admNo.toLowerCase())) errors.push('Duplicate in file');
        if (admNo) seenBatch.add(admNo.toLowerCase());

        return {
          rowNum: r.__rowNum,
          valid: errors.length === 0,
          errors,
          record: {
            id: `STU-${Date.now()}-${r.__rowNum}`,
            tenant_id: activeTenantId,
            admission_no: admNo,
            roll_no: rollNo || String(r.__rowNum),
            full_name: fullName,
            program_id: matchedProg?.id || '',
            division_id: matchedDiv?.id || '',
            gender: r.gender || 'Male',
            dob: r.dob || '2011-01-01',
            email: r.email || '',
            parent_name: parentName || 'Parent / Guardian',
            parent_phone: parentPhone || '-',
            admission_status: (r.admission_status || admissionStatuses[0]?.value || 'CONFIRMED').toUpperCase(),
            status_code: (r.status_code || studentStatuses[0]?.value || 'ACTIVE').toUpperCase(),
          },
        };
      });

      setImportFileName(file.name);
      setImportPreview(parsed);
    } catch (err) {
      showError('Parse Error', err.message || 'Unable to parse spreadsheet.');
    }
  };

  const confirmImportStudents = () => {
    const validRecords = importPreview.filter((item) => item.valid).map((item) => item.record);
    if (validRecords.length === 0) {
      showError('Nothing to Import', 'Fix row errors or upload a valid Excel file.');
      return;
    }
    setStudents((prev) => [...validRecords, ...prev]);
    showSuccess('Students Imported', `Successfully imported ${validRecords.length} students into directory.`);
    setImportFileName('');
    setImportPreview([]);
    setViewMode('LIST');
  };

  const openPromoteScreen = () => {
    const fromProg = tenantPrograms[0]?.id || '';
    const toProg = tenantPrograms[1]?.id || tenantPrograms[0]?.id || '';
    const toDiv = tenantDivisions.find((d) => d.program_id === toProg)?.id || '';
    setPromoteConfig({ from_program_id: fromProg, to_program_id: toProg, to_division_id: toDiv });
    const eligibleIds = students
      .filter((s) => s.tenant_id === activeTenantId && (!fromProg || s.program_id === fromProg))
      .map((s) => s.id);
    setSelectedPromoteIds(eligibleIds);
    setViewMode('PROMOTE');
  };

  const handleConfirmPromote = (e) => {
    e.preventDefault();
    if (selectedPromoteIds.length === 0) {
      showError('No Students Selected', 'Select at least one student to promote.');
      return;
    }
    if (!promoteConfig.to_program_id) {
      showError('Target Required', `Please choose target ${programLabel}.`);
      return;
    }
    const idSet = new Set(selectedPromoteIds);
    setStudents((prev) =>
      prev.map((s) =>
        idSet.has(s.id)
          ? {
              ...s,
              program_id: promoteConfig.to_program_id,
              division_id: promoteConfig.to_division_id || s.division_id,
            }
          : s
      )
    );
    showSuccess(
      'Students Promoted',
      `Promoted ${selectedPromoteIds.length} student(s) to ${getProgramName(promoteConfig.to_program_id)}.`
    );
    setViewMode('LIST');
  };

  if (viewMode === 'PROMOTE') {
    const sourceStudents = students.filter(
      (s) => s.tenant_id === activeTenantId && (!promoteConfig.from_program_id || s.program_id === promoteConfig.from_program_id)
    );
    const targetDivisions = tenantDivisions.filter((d) => d.program_id === promoteConfig.to_program_id);
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Students
            </button>
            <h2 className="erp-card-title">Bulk {programLabel} Promotion</h2>
          </div>
          <button type="submit" form="promote-form" className="erp-btn-primary">
            <TrendingUp size={15} /> Promote ({selectedPromoteIds.length}) Students
          </button>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={() => {
              const passingIds = sourceStudents
                .filter((stu) => {
                  const sMarks = examMarks.filter((m) => m.student_id === stu.id);
                  return sMarks.length === 0 || !sMarks.some((m) => m.status_code === 'FAIL');
                })
                .map((s) => s.id);
              setSelectedPromoteIds(passingIds);
              showToast(`Selected ${passingIds.length} passed student(s) ready for auto-promotion`, 'success');
            }}
          >
            Auto-Select All Passed Students
          </button>
        </div>

        <form id="promote-form" onSubmit={handleConfirmPromote}>
          <div className="erp-form-grid" style={{ marginBottom: 16 }}>
            <div className="erp-form-group">
              <label className="erp-form-label">From {programLabel}</label>
              <SearchableSelect
                options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))}
                value={promoteConfig.from_program_id}
                onChange={(val) => {
                  setPromoteConfig((p) => ({ ...p, from_program_id: val }));
                  setSelectedPromoteIds(
                    students.filter((s) => s.tenant_id === activeTenantId && s.program_id === val).map((s) => s.id)
                  );
                }}
              />
            </div>
            <div className="erp-form-group">
              <label className="erp-form-label">Promote To {programLabel} *</label>
              <SearchableSelect
                options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))}
                value={promoteConfig.to_program_id}
                onChange={(val) => {
                  const firstDiv = tenantDivisions.find((d) => d.program_id === val)?.id || '';
                  setPromoteConfig((p) => ({ ...p, to_program_id: val, to_division_id: firstDiv }));
                }}
              />
            </div>
            <div className="erp-form-group">
              <label className="erp-form-label">Assign {divisionLabel}</label>
              <SearchableSelect
                options={targetDivisions.map((d) => ({ value: d.id, label: d.name }))}
                value={promoteConfig.to_division_id}
                onChange={(val) => setPromoteConfig((p) => ({ ...p, to_division_id: val }))}
              />
            </div>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 42 }}>
                    <input
                      type="checkbox"
                      checked={sourceStudents.length > 0 && selectedPromoteIds.length === sourceStudents.length}
                      onChange={(e) =>
                        setSelectedPromoteIds(e.target.checked ? sourceStudents.map((s) => s.id) : [])
                      }
                    />
                  </th>
                  <th>Admission No</th>
                  <th>Roll No</th>
                  <th>Student Name</th>
                  <th>Current {programLabel}</th>
                  <th>Current {divisionLabel}</th>
                </tr>
              </thead>
              <tbody>
                {sourceStudents.length === 0 ? (
                  <tr><td colSpan={6} className="erp-empty-cell">No students found in selected {programLabel}.</td></tr>
                ) : (
                  sourceStudents.map((stu) => {
                    const checked = selectedPromoteIds.includes(stu.id);
                    return (
                      <tr key={stu.id}>
                        <td>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedPromoteIds((prev) =>
                                checked ? prev.filter((id) => id !== stu.id) : [...prev, stu.id]
                              )
                            }
                          />
                        </td>
                        <td><code>{stu.admission_no}</code></td>
                        <td>{stu.roll_no}</td>
                        <td><strong>{stu.full_name}</strong></td>
                        <td>{getProgramName(stu.program_id)}</td>
                        <td>{getDivisionName(stu.division_id)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </form>
      </div>
    );
  }

  if (viewMode === 'BONAFIDE' && viewStudent) {
    const today = new Date().toISOString().slice(0, 10);
    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('VIEW')}>
            <ArrowLeft size={14} /> Back to Student Details
          </button>
          <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print Bonafide Certificate
          </button>
        </div>

        <div className="receipt-sheet">
          <div className="receipt-header">
            <div>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{activeInstitution?.name}</h2>
              <div style={{ fontSize: 12.5, color: '#64748b' }}>
                {activeInstitution?.city}, {activeInstitution?.state} • {activeInstitution?.phone} • {activeInstitution?.email}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12.5 }}>
              <div><strong>Ref:</strong> CERT/{viewStudent.admission_no}</div>
              <div><strong>Date:</strong> {today}</div>
            </div>
          </div>

          <h3 style={{ textAlign: 'center', margin: '18px 0', fontSize: 18, fontWeight: 800, textDecoration: 'underline', color: '#0f172a' }}>
            BONAFIDE &amp; CHARACTER CERTIFICATE
          </h3>

          <p style={{ fontSize: 14.5, lineHeight: 1.85, color: '#1e293b', margin: '18px 0' }}>
            This is to certify that <strong>{viewStudent.full_name}</strong> (Admission No: <strong>{viewStudent.admission_no}</strong>, Roll No: <strong>{viewStudent.roll_no}</strong>), Child of <strong>{viewStudent.parent_name}</strong>, is a bonafide regular student of <strong>{activeInstitution?.name}</strong> studying in <strong>{getProgramName(viewStudent.program_id)} ({getDivisionName(viewStudent.division_id)})</strong> for the current academic session.
          </p>
          <p style={{ fontSize: 14.5, lineHeight: 1.85, color: '#1e293b', margin: '12px 0' }}>
            According to our institution admission register, their Date of Birth is <strong>{viewStudent.dob}</strong> and their conduct and character during the period of study have been found good.
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 48, paddingTop: 16, borderTop: '1px dashed #cbd5e1', fontSize: 13 }}>
            <div>Office Seal &amp; Clerk</div>
            <div style={{ textAlign: 'right' }}>
              <strong>Principal</strong>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>{activeInstitution?.name}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'TC' && viewStudent) {
    const today = viewStudent.tc_issued_on || new Date().toISOString().slice(0, 10);
    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('VIEW')}>
            <ArrowLeft size={14} /> Back to Student Details
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            {canEdit && viewStudent.status_code !== 'TC_ISSUED' && (
              <button type="button" className="erp-btn-secondary" onClick={() => issueStudentTc(viewStudent)}>
                <CheckCircle2 size={15} /> Confirm &amp; Issue TC
              </button>
            )}
            <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print Transfer Certificate
            </button>
          </div>
        </div>

        <div className="receipt-sheet">
          <div className="receipt-header">
            <div>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{activeInstitution?.name}</h2>
              <div style={{ fontSize: 12.5, color: '#64748b' }}>
                {activeInstitution?.city}, {activeInstitution?.state} • {activeInstitution?.phone} • {activeInstitution?.email}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12.5 }}>
              <div><strong>TC No:</strong> TC-{viewStudent.admission_no}</div>
              <div><strong>Issue Date:</strong> {today}</div>
            </div>
          </div>

          <h3 style={{ textAlign: 'center', margin: '16px 0', fontSize: 18, fontWeight: 800, textDecoration: 'underline', color: '#0f172a' }}>
            TRANSFER &amp; LEAVING CERTIFICATE
          </h3>

          <div className="receipt-meta-grid">
            <div><strong>Student Name:</strong> {viewStudent.full_name}</div>
            <div><strong>Admission No:</strong> {viewStudent.admission_no}</div>
            <div><strong>Parent Name:</strong> {viewStudent.parent_name}</div>
            <div><strong>Date of Birth:</strong> {viewStudent.dob}</div>
            <div><strong>Last Enrolled {programLabel}:</strong> {getProgramName(viewStudent.program_id)}</div>
            <div><strong>{divisionLabel}:</strong> {getDivisionName(viewStudent.division_id)}</div>
            <div><strong>Conduct &amp; Character:</strong> Good</div>
            <div><strong>Fee Clearance:</strong> Settled</div>
          </div>

          <p style={{ fontSize: 13.5, lineHeight: 1.8, color: '#334155', margin: '16px 0' }}>
            Certified that the above particulars correspond accurately with the Student Admission Register maintained by <strong>{activeInstitution?.name}</strong> and the student is granted an official Transfer Certificate upon parent request.
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 44, paddingTop: 16, borderTop: '1px dashed #cbd5e1', fontSize: 13 }}>
            <div>Class Teacher &amp; Office Clerk</div>
            <div style={{ textAlign: 'right' }}>
              <strong>Principal</strong>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>{activeInstitution?.name}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'IMPORT') {
    const validCount = importPreview.filter((r) => r.valid).length;
    const errorCount = importPreview.length - validCount;

    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Students
            </button>
            <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileSpreadsheet size={18} color="#0284c7" />
              Import Students via Excel / CSV
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="erp-btn-secondary" onClick={handleDownloadTemplate}>
              <Download size={15} /> Download Sample Excel
            </button>
            <button
              type="button"
              className="erp-btn-primary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} /> Select Excel / CSV File
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          style={{ display: 'none' }}
          onChange={handleImportFile}
        />

        <div className="excel-dropzone-box" onClick={() => fileInputRef.current?.click()}>
          <FileSpreadsheet size={34} color="#0284c7" />
          <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginTop: 8 }}>
            {importFileName ? `Loaded: ${importFileName}` : 'Click to Upload .xlsx, .xls, or .csv Student Sheet'}
          </div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
            Columns supported: admission_no, roll_no, full_name, class_name, section_name, gender, dob, email, parent_name, parent_phone
          </div>
        </div>

        {importPreview.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <span className="erp-badge badge-blue">Total Rows: {importPreview.length}</span>
                <span className="erp-badge badge-green">Ready to Import: {validCount}</span>
                {errorCount > 0 && <span className="erp-badge badge-red">Skipped / Errors: {errorCount}</span>}
              </div>
              <button
                type="button"
                className="erp-btn-primary"
                disabled={validCount === 0}
                onClick={confirmImportStudents}
              >
                <CheckCircle2 size={15} /> Import {validCount} Valid Students
              </button>
            </div>

            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Status</th>
                    <th>Admission No</th>
                    <th>Roll No</th>
                    <th>Student Name</th>
                    <th>{programLabel}</th>
                    <th>{divisionLabel}</th>
                    <th>Parent &amp; Phone</th>
                  </tr>
                </thead>
                <tbody>
                  {importPreview.map((item) => (
                    <tr key={item.rowNum}>
                      <td>#{item.rowNum}</td>
                      <td>
                        {item.valid ? (
                          <span className="erp-badge badge-green">
                            <CheckCircle2 size={12} /> Ready
                          </span>
                        ) : (
                          <span className="erp-badge badge-red">
                            <AlertCircle size={12} /> {item.errors.join(', ')}
                          </span>
                        )}
                      </td>
                      <td><code>{item.record.admission_no || '-'}</code></td>
                      <td>{item.record.roll_no}</td>
                      <td><strong>{item.record.full_name || '-'}</strong></td>
                      <td>{getProgramName(item.record.program_id)}</td>
                      <td>{getDivisionName(item.record.division_id)}</td>
                      <td>{item.record.parent_name} ({item.record.parent_phone})</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (viewMode === 'VIEW' && viewStudent) {
    const stuAtt = attendance.filter((a) => a.student_id === viewStudent.id);
    const presentCount = stuAtt.filter((a) => a.status_code === 'PRESENT').length;
    const attPct = stuAtt.length > 0 ? Math.round((presentCount / stuAtt.length) * 100) : 100;
    const stuFees = fees.filter((f) => f.student_id === viewStudent.id);
    const feeTotal = stuFees.reduce((sum, f) => sum + Number(f.amount || 0), 0);
    const feePaid = stuFees.reduce((sum, f) => sum + Number(f.paid_amount || 0), 0);
    const feePending = Math.max(0, feeTotal - feePaid);
    const stuMarksAll = examMarks.filter((m) => m.student_id === viewStudent.id);
    const stuMarks = stuMarksAll.filter((m) => !studentExamTypeFilter || (m.exam_type || 'MID_TERM') === studentExamTypeFilter);

    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Students
            </button>
            <h2 className="erp-card-title">Student Details &amp; ID Card — {viewStudent.full_name}</h2>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="erp-btn-secondary" onClick={() => setViewMode('BONAFIDE')}>
              <FileCheck size={14} /> Bonafide Certificate
            </button>
            <button type="button" className="erp-btn-secondary" onClick={() => setViewMode('TC')}>
              <FileText size={14} /> Transfer Certificate
            </button>
            {canEdit && (
              <button type="button" className="erp-btn-secondary" onClick={() => openEdit(viewStudent)}>
                <Edit3 size={14} /> Edit Student
              </button>
            )}
            <div style={{ minWidth: 165 }}>
              <SearchableSelect
                options={[
                  { value: 'CLASSIC_BLUE', label: 'Classic Blue ID' },
                  { value: 'MODERN_CARD', label: 'Modern Indigo ID' },
                  { value: 'COMPACT_LANYARD', label: 'Compact Lanyard ID' },
                ]}
                value={idCardTemplate}
                onChange={setIdCardTemplate}
              />
            </div>
            <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print ID Card &amp; Summary
            </button>
          </div>
        </div>

        <div
          className="receipt-sheet"
          style={{
            borderTop:
              idCardTemplate === 'MODERN_CARD'
                ? '6px solid #4f46e5'
                : idCardTemplate === 'COMPACT_LANYARD'
                ? '4px solid #059669'
                : '6px solid #0284c7',
            maxWidth: idCardTemplate === 'COMPACT_LANYARD' ? 680 : undefined,
          }}
        >
          <div className="receipt-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: 12,
                  background: '#e0f2fe',
                  color: '#0284c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: 20,
                  overflow: 'hidden',
                  border: '2px solid #bae6fd',
                  flexShrink: 0,
                }}
              >
                {viewStudent.photo_url ? (
                  <img src={viewStudent.photo_url} alt={viewStudent.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  (viewStudent.full_name || 'ST').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
                )}
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{activeInstitution?.name}</h2>
                <div style={{ fontSize: 12.5, color: '#64748b' }}>
                  {activeInstitution?.city}, {activeInstitution?.state} • STUDENT IDENTITY &amp; ACADEMIC PROFILE
                </div>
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
            <div><strong>Parent Name:</strong> {viewStudent.parent_name}</div>
            <div><strong>Parent WhatsApp:</strong> {viewStudent.parent_phone}</div>
            <div><strong>Email:</strong> {viewStudent.email || '-'}</div>
            <div><strong>APAAR ID:</strong> {viewStudent.apaar_id || '-'}</div>
            <div><strong>Samagra ID:</strong> {viewStudent.samagra_id || '-'}</div>
            <div><strong>Scholar No:</strong> {viewStudent.scholar_id || '-'}</div>
            <div><strong>SSMID:</strong> {viewStudent.ssmid || '-'}</div>
            <div><strong>Admission Status:</strong> <StatusBadge moduleKey="ADMISSION" statusCode={viewStudent.admission_status} /></div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {DOC_CHECKLIST_ITEMS.map((doc) => {
              const verified = viewStudent.docs_verified?.[doc.key] ?? (doc.key !== 'previous_tc');
              return (
                <span key={doc.key} className={`erp-status-pill ${verified ? 'pill-green' : 'pill-slate'}`}>
                  {verified ? '✓' : '○'} {doc.label}
                </span>
              );
            })}
          </div>

          <div className="modern-kpi-grid" style={{ marginBottom: 18 }}>
            <div className="modern-kpi-card">
              <div className="kpi-title-text">Attendance Rate</div>
              <div className="kpi-value-text">{attPct}%</div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>{presentCount} / {stuAtt.length} days present</div>
            </div>
            <div className="modern-kpi-card">
              <div className="kpi-title-text">Total Fees Billed</div>
              <div className="kpi-value-text">₹{feeTotal.toLocaleString('en-IN')}</div>
              <div style={{ fontSize: 11.5, color: '#059669' }}>Paid: ₹{feePaid.toLocaleString('en-IN')}</div>
            </div>
            <div className="modern-kpi-card">
              <div className="kpi-title-text">Pending Balance</div>
              <div className="kpi-value-text" style={{ color: feePending > 0 ? '#ef4444' : '#059669' }}>
                ₹{feePending.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>{stuFees.length} fee invoice(s)</div>
            </div>
            <div className="modern-kpi-card">
              <div className="kpi-title-text">Evaluated Exams</div>
              <div className="kpi-value-text">{stuMarks.length}</div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>Recorded subject marks</div>
            </div>
          </div>

          {stuMarksAll.length > 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 14, color: '#0f172a' }}>Examination Marks ({stuMarks.length})</strong>
                <div className="no-print" style={{ minWidth: 210 }}>
                  <SearchableSelect
                    options={[{ value: '', label: 'All Exam Types' }, ...EXAM_TYPES]}
                    value={studentExamTypeFilter}
                    onChange={setStudentExamTypeFilter}
                  />
                </div>
              </div>
              <div className="erp-table-responsive">
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Exam Type</th>
                      <th>Exam</th>
                      <th>Subject</th>
                      <th>Score</th>
                      <th>Grade</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stuMarks.map((m) => (
                      <tr key={m.id}>
                        <td><span className="erp-status-pill pill-blue">{EXAM_TYPES.find((t) => t.value === m.exam_type)?.label || m.exam_type || 'Exam'}</span></td>
                        <td>{m.exam_name}</td>
                        <td>{getSubjectName(m.subject_id)}</td>
                        <td><strong>{m.marks_obtained} / {m.max_marks}</strong></td>
                        <td><span className="erp-badge badge-blue">{m.grade}</span></td>
                        <td><StatusBadge moduleKey="EXAM" statusCode={m.status_code} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(() => {
            const stuHistory = (historicalMarks || []).filter((h) => h.tenant_id === activeTenantId && h.student_id === viewStudent.id);
            if (stuHistory.length === 0) return null;
            return (
              <div style={{ marginTop: 18 }}>
                <strong style={{ fontSize: 14, color: '#0f172a', display: 'block', marginBottom: 8 }}>
                  Previous Class Final Mark Sheets ({stuHistory.length})
                </strong>
                <div className="erp-table-responsive">
                  <table className="erp-table">
                    <thead><tr><th>Academic Year</th><th>Previous Class</th><th>Exam</th><th>Total</th><th>% / Grade</th><th>Rank</th><th>Result</th></tr></thead>
                    <tbody>
                      {stuHistory.map((h) => (
                        <tr key={h.id}>
                          <td><strong>{h.academic_year}</strong></td>
                          <td>{h.prev_class}</td>
                          <td>{h.exam_name}</td>
                          <td>{h.total_obtained} / {h.total_max}</td>
                          <td>{h.percentage}% ({h.grade})</td>
                          <td><span className="erp-status-pill pill-purple">Rank #{h.rank}</span></td>
                          <td><span className="erp-status-pill pill-green">{h.result}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    );
  }

  if (viewMode === 'BATCH_ID_CARDS') {
    const chosenStudents = tenantStudents.filter((s) => selectedIds.includes(s.id));
    const listToPrint = chosenStudents.length > 0 ? chosenStudents : filteredStudents;
    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
            <ArrowLeft size={14} /> Back to Directory
          </button>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{listToPrint.length} ID Card(s) Ready</span>
            <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print All ({listToPrint.length}) ID Cards
            </button>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          {listToPrint.map((stu) => (
            <div key={stu.id} className="receipt-sheet" style={{ margin: 0, borderTop: '5px solid #0284c7', padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: 10, marginBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: '#0f172a' }}>{activeInstitution?.name}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>STUDENT IDENTITY CARD</div>
                </div>
                <code style={{ fontWeight: 700, fontSize: 11.5, color: '#0284c7' }}>{stu.admission_no}</code>
              </div>
              <div style={{ fontSize: 12.5, lineHeight: 1.7 }}>
                <div><strong>Name:</strong> {stu.full_name}</div>
                <div><strong>{programLabel} / {divisionLabel}:</strong> {getProgramName(stu.program_id)} ({getDivisionName(stu.division_id)})</div>
                <div><strong>Roll No:</strong> {stu.roll_no} • <strong>DOB:</strong> {stu.dob}</div>
                <div><strong>Parent:</strong> {stu.parent_name} ({stu.parent_phone})</div>
                {(stu.apaar_id || stu.scholar_id) && (
                  <div style={{ fontSize: 11, color: '#475569' }}>
                    {stu.apaar_id ? `APAAR: ${stu.apaar_id} ` : ''}{stu.scholar_id ? `• Scholar: ${stu.scholar_id}` : ''}
                  </div>
                )}
              </div>
            </div>
          ))}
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
          <div className="erp-form-group"><label className="erp-form-label">Parent Phone *</label><input className="erp-form-input" required value={form.parent_phone || ''} onChange={(e) => setForm({ ...form, parent_phone: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">APAAR ID (12-Digit Edu ID)</label><input className="erp-form-input" placeholder="e.g. AP-9981-2201" value={form.apaar_id || ''} onChange={(e) => setForm({ ...form, apaar_id: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Samagra ID</label><input className="erp-form-input" placeholder="e.g. SMG-442190" value={form.samagra_id || ''} onChange={(e) => setForm({ ...form, samagra_id: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Scholar Number</label><input className="erp-form-input" placeholder="e.g. SCH-1042" value={form.scholar_id || ''} onChange={(e) => setForm({ ...form, scholar_id: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">SSMID</label><input className="erp-form-input" placeholder="e.g. SSM-77102" value={form.ssmid || ''} onChange={(e) => setForm({ ...form, ssmid: e.target.value })} /></div>
          {(activeInstitution?.custom_student_fields || []).map((cf) => (
            <div key={cf.key} className="erp-form-group">
              <label className="erp-form-label">{cf.label} (Custom)</label>
              <input
                className="erp-form-input"
                value={form.custom_fields?.[cf.key] || ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    custom_fields: { ...(prev.custom_fields || {}), [cf.key]: e.target.value },
                  }))
                }
              />
            </div>
          ))}
          <div className="erp-form-group">
            <label className="erp-form-label">Admission Status (Master)</label>
            <SearchableSelect options={admissionStatuses} value={form.admission_status || ''} onChange={(val) => setForm({ ...form, admission_status: val })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Student Status (Master)</label>
            <SearchableSelect options={studentStatuses} value={form.status_code || ''} onChange={(val) => setForm({ ...form, status_code: val })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Student ID Photo</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label className="erp-btn-secondary erp-btn-sm" style={{ cursor: 'pointer' }}>
                <Camera size={14} /> {form.photo_url ? 'Change Photo' : 'Upload Photo'}
                <input type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
              </label>
              {form.photo_url && (
                <img src={form.photo_url} alt="Preview" style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', border: '1px solid #cbd5e1' }} />
              )}
            </div>
          </div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="erp-form-label">Verified Admission Documents</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 4 }}>
              {DOC_CHECKLIST_ITEMS.map((doc) => {
                const checked = Boolean(form.docs_verified?.[doc.key]);
                return (
                  <label key={doc.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          docs_verified: { ...(prev.docs_verified || {}), [doc.key]: e.target.checked },
                        }))
                      }
                    />
                    <span>{doc.label}</span>
                  </label>
                );
              })}
            </div>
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
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="erp-btn-secondary" onClick={() => setViewMode('BATCH_ID_CARDS')}>
            <Printer size={15} /> Batch Print ID Cards {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
          </button>
          <button type="button" className="erp-btn-secondary" onClick={handleExportExcel}>
            <Download size={15} /> Export Excel
          </button>
          {canEdit && (
            <button type="button" className="erp-btn-secondary" onClick={openPromoteScreen}>
              <TrendingUp size={15} /> Bulk Promote
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              className="erp-btn-secondary"
              onClick={() => {
                setImportFileName('');
                setImportPreview([]);
                setViewMode('IMPORT');
              }}
            >
              <Upload size={15} /> Import Excel
            </button>
          )}
        </div>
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
              <th style={{ width: 36 }}>
                <input
                  type="checkbox"
                  checked={paginatedRows.length > 0 && paginatedRows.every((s) => selectedIds.includes(s.id))}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? paginatedRows.map((s) => s.id) : [])
                  }
                />
              </th>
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
              <tr><td colSpan={11} className="erp-empty-cell">No students match your filters.</td></tr>
            ) : (
              paginatedRows.map((stu) => {
                const isChecked = selectedIds.includes(stu.id);
                return (
                <tr key={stu.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() =>
                        setSelectedIds((prev) => (isChecked ? prev.filter((id) => id !== stu.id) : [...prev, stu.id]))
                      }
                    />
                  </td>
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
                        title="View Student Details & ID Card"
                        onClick={() => {
                          setViewStudent(stu);
                          setViewMode('VIEW');
                        }}
                      >
                        <Eye size={14} />
                      </button>
                      {canEdit && (
                        <button type="button" className="erp-btn-icon btn-edit" title="Edit Student" onClick={() => openEdit(stu)}><Edit3 size={14} /></button>
                      )}
                      {canDelete && (
                        <button type="button" className="erp-btn-icon btn-delete" title="Delete Student" onClick={() => handleDeleteStudent(stu)}><Trash2 size={14} /></button>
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

      <Pagination currentPage={safePage} totalItems={filteredStudents.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
