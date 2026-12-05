import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpenCheck, Camera, CheckCircle2, Download, Edit3, Eye, Plus, Save, Send, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { exportToExcel } from '../utils/excel';
import { confirmAction, showError, showSuccess, showToast } from '../utils/swal';

export default function HomeworkModule({ selectedChildId }) {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    programs,
    divisions,
    subjects,
    students,
    homework,
    setHomework,
    homeworkSubmissions,
    setHomeworkSubmissions,
    classActivities,
    setClassActivities,
    hasPermission,
    logActivity,
  } = useApp();

  const [subTab, setSubTab] = useState('homework'); // 'homework' | 'activities'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM' | 'SUBMISSIONS' | 'SUBMIT' | 'ACTV_FORM'
  const [actvForm, setActvForm] = useState({ program_id: '', division_id: '', title: '', description: '', media_name: '', media_type: 'IMAGE', media_size_mb: 0.5 });
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [editingId, setEditingId] = useState(null);
  const [activeHomework, setActiveHomework] = useState(null);
  const [form, setForm] = useState({
    program_id: '',
    division_id: '',
    subject_id: '',
    title: '',
    description: '',
    assigned_date: new Date().toISOString().slice(0, 10),
    due_date: '2026-12-10',
    max_marks: 20,
    status_code: 'ACTIVE',
  });

  const [submitForm, setSubmitForm] = useState({
    submission_note: '',
    attachment_name: '',
  });
  const [gradeDrafts, setGradeDrafts] = useState({});

  const programLabel = activeInstitution?.program_label || 'Class';
  const divisionLabel = activeInstitution?.division_label || 'Section';
  const canEdit = hasPermission('homework', 'edit') || hasPermission('homework', 'create');
  const canDelete = hasPermission('homework', 'delete');
  const isStudentOrParent = currentUser?.role === 'STUDENT' || currentUser?.role === 'PARENT';

  const tenantPrograms = useMemo(() => programs.filter((p) => p.tenant_id === activeTenantId && p.is_active), [programs, activeTenantId]);
  const tenantDivisions = useMemo(() => divisions.filter((d) => d.tenant_id === activeTenantId && d.is_active), [divisions, activeTenantId]);
  const tenantSubjects = useMemo(() => subjects.filter((s) => s.tenant_id === activeTenantId && s.is_active), [subjects, activeTenantId]);
  const tenantStudents = useMemo(() => students.filter((s) => s.tenant_id === activeTenantId), [students, activeTenantId]);

  const activeStudent = useMemo(() => {
    if (currentUser?.role === 'STUDENT') {
      return tenantStudents.find((s) => s.id === currentUser.student_id) || null;
    }
    if (currentUser?.role === 'PARENT') {
      const targetId = selectedChildId || (currentUser.child_ids || [])[0];
      return tenantStudents.find((s) => s.id === targetId) || null;
    }
    return null;
  }, [currentUser, selectedChildId, tenantStudents]);

  const getProgramName = (id) => programs.find((p) => p.id === id)?.name || '-';
  const getDivisionName = (id) => divisions.find((d) => d.id === id)?.name || 'All';
  const getSubjectName = (id) => subjects.find((s) => s.id === id)?.name || '-';

  const filteredHomework = useMemo(() => {
    const q = search.trim().toLowerCase();
    return homework
      .filter((hw) => hw.tenant_id === activeTenantId)
      .filter((hw) => {
        if (isStudentOrParent && activeStudent) {
          if (hw.program_id !== activeStudent.program_id) return false;
          if (hw.division_id && hw.division_id !== activeStudent.division_id) return false;
        }
        return true;
      })
      .filter((hw) => !programFilter || hw.program_id === programFilter)
      .filter((hw) => !statusFilter || hw.status_code === statusFilter)
      .filter((hw) => {
        if (!q) return true;
        return (
          hw.title.toLowerCase().includes(q) ||
          (hw.description || '').toLowerCase().includes(q) ||
          getSubjectName(hw.subject_id).toLowerCase().includes(q) ||
          (hw.assigned_by || '').toLowerCase().includes(q)
        );
      });
  }, [homework, activeTenantId, isStudentOrParent, activeStudent, programFilter, statusFilter, search, subjects]);

  const { rows: paginatedRows, safePage } = paginateItems(filteredHomework, page, pageSize);

  const openCreate = () => {
    const prog = tenantPrograms[0]?.id || '';
    const div = tenantDivisions.find((d) => d.program_id === prog)?.id || '';
    setEditingId(null);
    setForm({
      program_id: prog,
      division_id: div,
      subject_id: tenantSubjects[0]?.id || '',
      title: '',
      description: '',
      assigned_date: new Date().toISOString().slice(0, 10),
      due_date: '2026-12-12',
      max_marks: 20,
      status_code: 'ACTIVE',
    });
    setViewMode('FORM');
  };

  const openEdit = (hw) => {
    setEditingId(hw.id);
    setForm({ ...hw });
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (editingId) {
      setHomework((prev) => prev.map((h) => (h.id === editingId ? { ...form, id: editingId } : h)));
      showSuccess('Assignment Updated', form.title);
    } else {
      setHomework((prev) => [
        {
          ...form,
          id: `HW-${Date.now()}`,
          tenant_id: activeTenantId,
          assigned_by: currentUser?.name || 'Faculty',
        },
        ...prev,
      ]);
      showSuccess('Homework Assigned', `${form.title} published.`);
    }
    setViewMode('LIST');
  };

  const handleDelete = async (hw) => {
    const ok = await confirmAction({
      title: `Delete "${hw.title}"?`,
      text: 'This assignment and its submission records will be removed.',
      confirmButtonText: 'Yes, Delete',
      confirmButtonColor: '#ef4444',
    });
    if (!ok) return;
    setHomework((prev) => prev.filter((h) => h.id !== hw.id));
    setHomeworkSubmissions((prev) => prev.filter((s) => s.homework_id !== hw.id));
    showToast('Assignment deleted', 'warning');
  };

  const openSubmissions = (hw) => {
    setActiveHomework(hw);
    const existing = homeworkSubmissions.filter((s) => s.homework_id === hw.id);
    const map = {};
    existing.forEach((s) => {
      map[s.student_id] = {
        marks_awarded: s.marks_awarded ?? '',
        remarks: s.remarks || '',
      };
    });
    setGradeDrafts(map);
    setViewMode('SUBMISSIONS');
  };

  const handleGradeSave = (studentId) => {
    if (!activeHomework) return;
    const draft = gradeDrafts[studentId] || {};
    const marks = draft.marks_awarded === '' ? null : Number(draft.marks_awarded);
    setHomeworkSubmissions((prev) => {
      const idx = prev.findIndex((s) => s.homework_id === activeHomework.id && s.student_id === studentId);
      if (idx >= 0) {
        return prev.map((s, i) =>
          i === idx ? { ...s, marks_awarded: marks, remarks: draft.remarks || '', status: 'GRADED' } : s
        );
      }
      return [
        {
          id: `HWS-${Date.now()}-${studentId}`,
          tenant_id: activeTenantId,
          homework_id: activeHomework.id,
          student_id: studentId,
          submitted_date: new Date().toISOString().slice(0, 10),
          submission_note: 'Evaluated offline in class',
          attachment_name: '',
          marks_awarded: marks,
          remarks: draft.remarks || '',
          status: 'GRADED',
        },
        ...prev,
      ];
    });
    showToast('Marks saved');
  };

  const openStudentSubmit = (hw) => {
    const existing = homeworkSubmissions.find(
      (s) => s.homework_id === hw.id && s.student_id === activeStudent?.id
    );
    setActiveHomework(hw);
    setSubmitForm({
      submission_note: existing?.submission_note || '',
      attachment_name: existing?.attachment_name || '',
    });
    setViewMode('SUBMIT');
  };

  const handleStudentSubmit = (e) => {
    e.preventDefault();
    if (!activeHomework || !activeStudent) return;
    setHomeworkSubmissions((prev) => {
      const idx = prev.findIndex(
        (s) => s.homework_id === activeHomework.id && s.student_id === activeStudent.id
      );
      if (idx >= 0) {
        return prev.map((s, i) =>
          i === idx
            ? {
                ...s,
                submitted_date: new Date().toISOString().slice(0, 10),
                submission_note: submitForm.submission_note,
                attachment_name: submitForm.attachment_name,
                status: 'SUBMITTED',
              }
            : s
        );
      }
      return [
        {
          id: `HWS-${Date.now()}`,
          tenant_id: activeTenantId,
          homework_id: activeHomework.id,
          student_id: activeStudent.id,
          submitted_date: new Date().toISOString().slice(0, 10),
          submission_note: submitForm.submission_note,
          attachment_name: submitForm.attachment_name || 'assignment_upload.pdf',
          marks_awarded: null,
          remarks: '',
          status: 'SUBMITTED',
        },
        ...prev,
      ];
    });
    showSuccess('Homework Submitted', `${activeHomework.title} submitted successfully.`);
    setViewMode('LIST');
  };

  const validateUploadSize = (file) => {
    if (!file) return true;
    const isImage = file.type.startsWith('image/');
    const maxMb = isImage ? Number(activeInstitution?.max_image_mb || 1) : Number(activeInstitution?.max_video_mb || 2);
    const sizeMb = file.size / (1024 * 1024);
    if (sizeMb > maxMb) {
      showError(
        'File Exceeds Upload Limit',
        `Selected ${isImage ? 'image' : 'file'} is ${sizeMb.toFixed(2)} MB. Institution policy limit is ${maxMb} MB for ${isImage ? 'images' : 'videos/documents'}.`
      );
      return false;
    }
    return true;
  };

  const openAddActivity = () => {
    setActvForm({
      program_id: tenantPrograms[0]?.id || '',
      division_id: tenantDivisions[0]?.id || '',
      title: '',
      description: '',
      media_name: '',
      media_type: 'IMAGE',
      media_size_mb: 0.6,
    });
    setViewMode('ACTV_FORM');
  };

  const saveActivity = (e) => {
    e.preventDefault();
    setClassActivities((prev) => [
      {
        ...actvForm,
        id: `ACTV-${Date.now()}`,
        tenant_id: activeTenantId,
        teacher_name: currentUser?.name || 'Class Teacher',
        date: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    logActivity('Homework & Classroom', 'Classroom Activity Posted', actvForm.title);
    showSuccess('Classroom Activity Shared', 'Visible exclusively to assigned class students and parents.');
    setSubTab('activities');
    setViewMode('LIST');
  };

  const handleExport = () => {
    exportToExcel({
      fileName: 'homework_assignments',
      sheetName: 'Homework',
      columns: [
        { header: 'Title', key: 'title' },
        { header: programLabel, get: (r) => getProgramName(r.program_id) },
        { header: divisionLabel, get: (r) => getDivisionName(r.division_id) },
        { header: 'Subject', get: (r) => getSubjectName(r.subject_id) },
        { header: 'Assigned Date', key: 'assigned_date' },
        { header: 'Due Date', key: 'due_date' },
        { header: 'Max Marks', key: 'max_marks' },
        { header: 'Assigned By', key: 'assigned_by' },
        { header: 'Status', key: 'status_code' },
      ],
      rows: filteredHomework,
    });
    showSuccess('Homework List Exported');
  };

  if (viewMode === 'FORM') {
    const availDivs = tenantDivisions.filter((d) => d.program_id === form.program_id);
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Homework
            </button>
            <h2 className="erp-card-title">{editingId ? 'Edit Assignment' : 'Assign New Homework'}</h2>
          </div>
          <button type="submit" form="hw-form" className="erp-btn-primary">
            <Save size={15} /> {editingId ? 'Update Assignment' : 'Publish Assignment'}
          </button>
        </div>

        <form id="hw-form" onSubmit={handleSave} className="erp-form-grid">
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="erp-form-label">Assignment Title *</label>
            <input className="erp-form-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Chapter 5 Worksheet" />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">{programLabel} *</label>
            <SearchableSelect
              options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))}
              value={form.program_id}
              onChange={(val) => {
                const nextDiv = tenantDivisions.find((d) => d.program_id === val)?.id || '';
                setForm({ ...form, program_id: val, division_id: nextDiv });
              }}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">{divisionLabel}</label>
            <SearchableSelect
              options={[{ value: '', label: `All ${divisionLabel}s` }, ...availDivs.map((d) => ({ value: d.id, label: d.name }))]}
              value={form.division_id}
              onChange={(val) => setForm({ ...form, division_id: val })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Subject *</label>
            <SearchableSelect
              options={tenantSubjects.map((s) => ({ value: s.id, label: s.name }))}
              value={form.subject_id}
              onChange={(val) => setForm({ ...form, subject_id: val })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Max Marks</label>
            <input type="number" min={1} className="erp-form-input" value={form.max_marks} onChange={(e) => setForm({ ...form, max_marks: Number(e.target.value) })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Assigned Date</label>
            <input type="date" className="erp-form-input" value={form.assigned_date} onChange={(e) => setForm({ ...form, assigned_date: e.target.value })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Due Date *</label>
            <input type="date" className="erp-form-input" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Status</label>
            <SearchableSelect
              options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'CLOSED', label: 'Closed' }]}
              value={form.status_code}
              onChange={(val) => setForm({ ...form, status_code: val })}
            />
          </div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="erp-form-label">Instructions *</label>
            <textarea rows={4} className="erp-form-textarea" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe exercises, questions, or reading chapters..." />
          </div>
        </form>
      </div>
    );
  }

  if (viewMode === 'SUBMISSIONS' && activeHomework) {
    const classStudents = tenantStudents.filter(
      (s) =>
        s.program_id === activeHomework.program_id &&
        (!activeHomework.division_id || s.division_id === activeHomework.division_id)
    );
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Homework
            </button>
            <div>
              <h2 className="erp-card-title">{activeHomework.title} — Submissions</h2>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                {getProgramName(activeHomework.program_id)} • {getSubjectName(activeHomework.subject_id)} • Max Marks: {activeHomework.max_marks}
              </div>
            </div>
          </div>
        </div>

        <div className="erp-table-responsive">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Student Name</th>
                <th>Status</th>
                <th>Submission Note &amp; File</th>
                <th>Marks ({activeHomework.max_marks})</th>
                <th>Remarks</th>
                <th style={{ textAlign: 'right' }}>Grade</th>
              </tr>
            </thead>
            <tbody>
              {classStudents.length === 0 ? (
                <tr><td colSpan={7} className="erp-empty-cell">No students enrolled in this class.</td></tr>
              ) : (
                classStudents.map((stu) => {
                  const sub = homeworkSubmissions.find(
                    (x) => x.homework_id === activeHomework.id && x.student_id === stu.id
                  );
                  const draft = gradeDrafts[stu.id] || {
                    marks_awarded: sub?.marks_awarded ?? '',
                    remarks: sub?.remarks || '',
                  };
                  return (
                    <tr key={stu.id}>
                      <td><strong>{stu.roll_no}</strong></td>
                      <td><strong>{stu.full_name}</strong></td>
                      <td>
                        <span className={`erp-status-pill ${sub?.status === 'GRADED' ? 'pill-green' : sub?.status === 'SUBMITTED' ? 'pill-blue' : 'pill-amber'}`}>
                          {sub?.status || 'PENDING'}
                        </span>
                      </td>
                      <td>
                        {sub ? (
                          <div>
                            <div style={{ fontSize: 12.5 }}>{sub.submission_note}</div>
                            {sub.attachment_name && (
                              <span style={{ fontSize: 11.5, color: '#0284c7', fontWeight: 600 }}>{sub.attachment_name}</span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: 12 }}>Not submitted yet</span>
                        )}
                      </td>
                      <td style={{ width: 110 }}>
                        <input
                          type="number"
                          min={0}
                          max={activeHomework.max_marks}
                          className="erp-form-input"
                          value={draft.marks_awarded}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [stu.id]: { ...draft, marks_awarded: e.target.value },
                            }))
                          }
                        />
                      </td>
                      <td>
                        <input
                          className="erp-form-input"
                          placeholder="Feedback..."
                          value={draft.remarks}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [stu.id]: { ...draft, remarks: e.target.value },
                            }))
                          }
                        />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => handleGradeSave(stu.id)}>
                          <CheckCircle2 size={13} /> Save
                        </button>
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

  if (viewMode === 'SUBMIT' && activeHomework) {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Homework
            </button>
            <h2 className="erp-card-title">Submit Assignment</h2>
          </div>
          <button type="submit" form="hw-submit-form" className="erp-btn-primary">
            <Send size={15} /> Submit Work
          </button>
        </div>

        <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0', marginBottom: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>{activeHomework.title}</div>
          <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>{activeHomework.description}</div>
          <div style={{ fontSize: 12, color: '#0284c7', marginTop: 6, fontWeight: 600 }}>
            Subject: {getSubjectName(activeHomework.subject_id)} • Due: {activeHomework.due_date} • Max Marks: {activeHomework.max_marks}
          </div>
        </div>

        <form id="hw-submit-form" onSubmit={handleStudentSubmit} className="erp-form-grid">
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="erp-form-label">Answer Notes *</label>
            <textarea rows={4} className="erp-form-textarea" required value={submitForm.submission_note} onChange={(e) => setSubmitForm({ ...submitForm, submission_note: e.target.value })} placeholder="Summarize your completed work or share notebook status..." />
          </div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="erp-form-label">
              Attachment File Name (Max {activeInstitution?.max_image_mb || 1} MB Images / {activeInstitution?.max_video_mb || 2} MB Docs &amp; Videos)
            </label>
            <input
              type="file"
              className="erp-form-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (!validateUploadSize(file)) {
                  e.target.value = '';
                  return;
                }
                setSubmitForm({ ...submitForm, attachment_name: file.name });
              }}
            />
            {submitForm.attachment_name && (
              <span style={{ fontSize: 12, color: '#059669', marginTop: 4 }}>Selected: {submitForm.attachment_name}</span>
            )}
          </div>
        </form>
      </div>
    );
  }

  if (viewMode === 'ACTV_FORM') {
    const availDivs = tenantDivisions.filter((d) => d.program_id === actvForm.program_id);
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Activities
            </button>
            <h2 className="erp-card-title">Share Classroom Activity Photos &amp; Media</h2>
          </div>
          <button type="submit" form="actv-form" className="erp-btn-primary">
            <Save size={15} /> Publish Activity
          </button>
        </div>

        <form id="actv-form" onSubmit={saveActivity} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">{programLabel} *</label><SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={actvForm.program_id} onChange={(val) => setActvForm({ ...actvForm, program_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">{divisionLabel}</label><SearchableSelect options={availDivs.map((d) => ({ value: d.id, label: d.name }))} value={actvForm.division_id} onChange={(val) => setActvForm({ ...actvForm, division_id: val })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Activity / Lesson Title *</label><input className="erp-form-input" required value={actvForm.title} onChange={(e) => setActvForm({ ...actvForm, title: e.target.value })} placeholder="e.g. Science Lab Demonstration" /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Classwork Notes *</label><textarea rows={3} className="erp-form-textarea" required value={actvForm.description} onChange={(e) => setActvForm({ ...actvForm, description: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="erp-form-label">
              Upload Photo, Audio, Video or PDF (Max {activeInstitution?.max_image_mb || 1} MB Images / {activeInstitution?.max_video_mb || 2} MB Audio &amp; Video)
            </label>
            <input
              type="file"
              accept="image/*,audio/*,video/*,.pdf"
              className="erp-form-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (!validateUploadSize(file)) {
                  e.target.value = '';
                  return;
                }
                const mType = file.type.startsWith('image/') ? 'IMAGE' : file.type.startsWith('audio/') ? 'AUDIO' : file.type.startsWith('video/') ? 'VIDEO' : 'DOCUMENT';
                setActvForm({ ...actvForm, media_name: file.name, media_type: mType, media_size_mb: Number((file.size / (1024 * 1024)).toFixed(2)) });
              }}
            />
            {actvForm.media_name && <div style={{ fontSize: 12, color: '#059669', marginTop: 4 }}>Attached ({actvForm.media_type}): {actvForm.media_name}</div>}
          </div>
        </form>
      </div>
    );
  }

  const activeCount = filteredHomework.filter((h) => h.status_code === 'ACTIVE').length;
  const totalSubmissions = homeworkSubmissions.filter((s) => s.tenant_id === activeTenantId).length;

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookOpenCheck size={18} color="#0284c7" />
          Homework &amp; Class Assignments
        </h2>
        <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={handleExport}>
          <Download size={14} /> Export Excel
        </button>
      </div>

      <div className="modern-kpi-grid" style={{ marginBottom: 16 }}>
        <div className="modern-kpi-card"><div className="kpi-title-text">Total Assignments</div><div className="kpi-value-text">{filteredHomework.length}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">Active Homework</div><div className="kpi-value-text" style={{ color: '#0284c7' }}>{activeCount}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">Submissions Logged</div><div className="kpi-value-text" style={{ color: '#059669' }}>{totalSubmissions}</div></div>
      </div>

      <div className="erp-tabs" style={{ marginBottom: 14 }}>
        <button type="button" className={`erp-tab-btn ${subTab === 'homework' ? 'active' : ''}`} onClick={() => setSubTab('homework')}>
          Homework Assignments ({filteredHomework.length})
        </button>
        <button type="button" className={`erp-tab-btn ${subTab === 'activities' ? 'active' : ''}`} onClick={() => setSubTab('activities')}>
          <Camera size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} /> Classroom Activities &amp; Media ({(classActivities || []).filter((a) => a.tenant_id === activeTenantId).length})
        </button>
      </div>

      {subTab === 'activities' ? (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ fontSize: 12.5, color: '#64748b' }}>
              Classroom photos, audio recaps &amp; lessons shared exclusively with parents/students of each class (Max {activeInstitution?.max_image_mb || 1} MB Images / {activeInstitution?.max_video_mb || 2} MB Media).
            </div>
            {canEdit && !isStudentOrParent && (
              <button type="button" className="erp-btn-primary erp-btn-sm" onClick={openAddActivity}>
                <Plus size={14} /> Share Activity / Photo
              </button>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {(classActivities || [])
              .filter((a) => a.tenant_id === activeTenantId)
              .filter((a) => !isStudentOrParent || !activeStudent || a.program_id === activeStudent.program_id)
              .map((act) => (
                <div key={act.id} style={{ padding: 14, borderRadius: 12, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span className="erp-status-pill pill-blue">{getProgramName(act.program_id)} ({getDivisionName(act.division_id)})</span>
                    <span className="erp-status-pill pill-purple">{act.media_type}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{act.title}</div>
                  <div style={{ fontSize: 12.5, color: '#475569', margin: '6px 0' }}>{act.description}</div>
                  <div style={{ fontSize: 11.5, color: '#0284c7' }}>
                    {act.media_name ? `File: ${act.media_name} (${act.media_size_mb} MB)` : 'Classroom Note'} • {act.teacher_name} ({act.date})
                  </div>
                </div>
              ))}
          </div>
        </div>
      ) : (
        <>
          <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search title, subject, faculty..."
        statusOptions={[{ value: 'ACTIVE', label: 'Active' }, { value: 'CLOSED', label: 'Closed' }]}
        statusValue={statusFilter}
        onStatusChange={(val) => { setStatusFilter(val); setPage(1); }}
        extraFilters={
          !isStudentOrParent && (
            <div style={{ minWidth: 180 }}>
              <SearchableSelect
                options={[{ value: '', label: `All ${programLabel}s` }, ...tenantPrograms.map((p) => ({ value: p.id, label: p.name }))]}
                value={programFilter}
                onChange={(val) => { setProgramFilter(val); setPage(1); }}
              />
            </div>
          )
        }
        actionLabel={canEdit && !isStudentOrParent ? 'Assign Homework' : ''}
        onAction={canEdit && !isStudentOrParent ? openCreate : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Assignment</th>
              <th>{programLabel}</th>
              <th>Subject</th>
              <th>Due Date</th>
              <th>Marks</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={7} className="erp-empty-cell">No homework assignments found.</td></tr>
            ) : (
              paginatedRows.map((hw) => {
                const subCount = homeworkSubmissions.filter((s) => s.homework_id === hw.id).length;
                const mySub = activeStudent
                  ? homeworkSubmissions.find((s) => s.homework_id === hw.id && s.student_id === activeStudent.id)
                  : null;
                return (
                  <tr key={hw.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{hw.title}</div>
                      <div style={{ fontSize: 12, color: '#64748b', maxWidth: 360 }}>{hw.description}</div>
                    </td>
                    <td>{getProgramName(hw.program_id)} • {getDivisionName(hw.division_id)}</td>
                    <td><strong>{getSubjectName(hw.subject_id)}</strong></td>
                    <td><strong>{hw.due_date}</strong></td>
                    <td>{mySub?.marks_awarded != null ? `${mySub.marks_awarded} / ${hw.max_marks}` : `${hw.max_marks} pts`}</td>
                    <td>
                      {isStudentOrParent ? (
                        <span className={`erp-status-pill ${mySub?.status === 'GRADED' ? 'pill-green' : mySub?.status === 'SUBMITTED' ? 'pill-blue' : 'pill-amber'}`}>
                          {mySub?.status || 'PENDING'}
                        </span>
                      ) : (
                        <span className={`erp-status-pill ${hw.status_code === 'ACTIVE' ? 'pill-green' : 'pill-slate'}`}>
                          {hw.status_code} ({subCount} sub)
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="erp-actions-group">
                        {isStudentOrParent ? (
                          currentUser?.role === 'STUDENT' && (
                            <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => openStudentSubmit(hw)}>
                              <Send size={13} /> {mySub ? 'Update' : 'Submit'}
                            </button>
                          )
                        ) : (
                          <>
                            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => openSubmissions(hw)}>
                              <Eye size={13} /> Submissions ({subCount})
                            </button>
                            {canEdit && (
                              <button type="button" className="erp-btn-icon btn-edit" title="Edit Assignment" onClick={() => openEdit(hw)}>
                                <Edit3 size={14} />
                              </button>
                            )}
                            {canDelete && (
                              <button type="button" className="erp-btn-icon btn-delete" title="Delete Assignment" onClick={() => handleDelete(hw)}>
                                <Trash2 size={14} />
                              </button>
                            )}
                          </>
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

          <Pagination currentPage={safePage} totalItems={filteredHomework.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      )}
    </div>
  );
}
