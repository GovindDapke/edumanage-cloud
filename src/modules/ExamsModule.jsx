import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, Eye, Plus, Printer, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { showSuccess } from '../utils/swal';

export default function ExamsModule({ selectedChildId }) {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    students,
    programs,
    divisions,
    subjects,
    examSchedules,
    setExamSchedules,
    examMarks,
    setExamMarks,
    getStatusOptions,
    hasPermission,
  } = useApp();

  const [subTab, setSubTab] = useState('schedules'); // 'schedules' | 'marks'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'ADD_SCHED' | 'ADD_MARK' | 'REPORT'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [markForm, setMarkForm] = useState({});
  const [schedForm, setSchedForm] = useState({});
  const [reportStudent, setReportStudent] = useState(null);

  const canEdit = hasPermission('exams', 'create') || hasPermission('exams', 'edit');
  const examStatuses = getStatusOptions(activeTenantId, 'EXAM', true);
  const schedStatuses = getStatusOptions(activeTenantId, 'EXAM_SCHEDULE', true);

  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantSubjects = subjects.filter((s) => s.tenant_id === activeTenantId && s.is_active);

  const filteredSchedules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return examSchedules
      .filter((es) => es.tenant_id === activeTenantId)
      .filter((es) => {
        const subName = tenantSubjects.find((s) => s.id === es.subject_id)?.name || '';
        const progName = tenantPrograms.find((p) => p.id === es.program_id)?.name || '';
        const matchQ =
          !q ||
          es.exam_name.toLowerCase().includes(q) ||
          subName.toLowerCase().includes(q) ||
          progName.toLowerCase().includes(q) ||
          es.room.toLowerCase().includes(q);
        const matchStatus = !statusFilter || es.status_code === statusFilter;
        return matchQ && matchStatus;
      });
  }, [examSchedules, activeTenantId, tenantSubjects, tenantPrograms, search, statusFilter]);

  const filteredMarks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return examMarks
      .filter((m) => m.tenant_id === activeTenantId)
      .filter((m) => {
        if (currentUser?.role === 'STUDENT') return m.student_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return m.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        return true;
      })
      .filter((m) => {
        const stuName = tenantStudents.find((s) => s.id === m.student_id)?.full_name || '';
        const subName = tenantSubjects.find((s) => s.id === m.subject_id)?.name || '';
        const matchQ = !q || stuName.toLowerCase().includes(q) || subName.toLowerCase().includes(q) || m.exam_name.toLowerCase().includes(q);
        const matchStatus = !statusFilter || m.status_code === statusFilter;
        return matchQ && matchStatus;
      });
  }, [examMarks, activeTenantId, currentUser, selectedChildId, tenantStudents, tenantSubjects, search, statusFilter]);

  const activeList = subTab === 'schedules' ? filteredSchedules : filteredMarks;
  const { rows: paginatedRows, safePage } = paginateItems(activeList, page, pageSize);

  const openAddSchedule = () => {
    setSchedForm({
      exam_name: 'Final Term Examination 2026',
      program_id: tenantPrograms[0]?.id || '',
      subject_id: tenantSubjects[0]?.id || '',
      exam_date: '2026-12-15',
      time_slot: '09:30 AM - 12:30 PM',
      room: 'Exam Hall A',
      max_marks: 100,
      passing_marks: 35,
      status_code: schedStatuses[0]?.value || 'SCHEDULED',
    });
    setViewMode('ADD_SCHED');
  };

  const saveSchedule = (e) => {
    e.preventDefault();
    setExamSchedules((prev) => [{ ...schedForm, id: `ES-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
    showSuccess('Exam Schedule Created');
    setViewMode('LIST');
  };

  const openAddMark = () => {
    setMarkForm({
      exam_name: 'Mid-Term Assessment 2026',
      student_id: tenantStudents[0]?.id || '',
      subject_id: tenantSubjects[0]?.id || '',
      marks_obtained: 82,
      max_marks: 100,
      grade: 'A',
      status_code: examStatuses[0]?.value || 'PASS',
    });
    setViewMode('ADD_MARK');
  };

  const saveMark = (e) => {
    e.preventDefault();
    const stu = tenantStudents.find((s) => s.id === markForm.student_id);
    setExamMarks((prev) => [{ ...markForm, id: `EXM-${Date.now()}`, tenant_id: activeTenantId, program_id: stu?.program_id || '' }, ...prev]);
    showSuccess('Exam Marks Recorded');
    setViewMode('LIST');
  };

  if (viewMode === 'ADD_SCHED') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Exams
            </button>
            <h2 className="erp-card-title">Schedule Examination</h2>
          </div>
          <button type="submit" form="sched-full-form" className="erp-btn-primary"><Save size={15} /> Save Schedule</button>
        </div>
        <form id="sched-full-form" onSubmit={saveSchedule} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Exam Title *</label><input className="erp-form-input" required value={schedForm.exam_name || ''} onChange={(e) => setSchedForm({ ...schedForm, exam_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">{activeInstitution?.program_label || 'Class'} *</label><SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={schedForm.program_id || ''} onChange={(val) => setSchedForm({ ...schedForm, program_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Subject *</label><SearchableSelect options={tenantSubjects.map((s) => ({ value: s.id, label: s.name }))} value={schedForm.subject_id || ''} onChange={(val) => setSchedForm({ ...schedForm, subject_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Exam Date *</label><input type="date" className="erp-form-input" required value={schedForm.exam_date || ''} onChange={(e) => setSchedForm({ ...schedForm, exam_date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Time Slot *</label><input className="erp-form-input" required value={schedForm.time_slot || ''} onChange={(e) => setSchedForm({ ...schedForm, time_slot: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Room / Hall</label><input className="erp-form-input" value={schedForm.room || ''} onChange={(e) => setSchedForm({ ...schedForm, room: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Max Marks</label><input type="number" className="erp-form-input" value={schedForm.max_marks || 100} onChange={(e) => setSchedForm({ ...schedForm, max_marks: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Passing Marks</label><input type="number" className="erp-form-input" value={schedForm.passing_marks || 35} onChange={(e) => setSchedForm({ ...schedForm, passing_marks: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Status</label><SearchableSelect options={schedStatuses} value={schedForm.status_code || ''} onChange={(val) => setSchedForm({ ...schedForm, status_code: val })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'ADD_MARK') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Marks
            </button>
            <h2 className="erp-card-title">Record Exam Marks</h2>
          </div>
          <button type="submit" form="exam-full-form" className="erp-btn-primary"><Save size={15} /> Save Marks</button>
        </div>
        <form id="exam-full-form" onSubmit={saveMark} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Exam Name *</label><input className="erp-form-input" required value={markForm.exam_name || ''} onChange={(e) => setMarkForm({ ...markForm, exam_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={markForm.student_id || ''} onChange={(val) => setMarkForm({ ...markForm, student_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Subject *</label><SearchableSelect options={tenantSubjects.map((s) => ({ value: s.id, label: s.name }))} value={markForm.subject_id || ''} onChange={(val) => setMarkForm({ ...markForm, subject_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Marks Obtained *</label><input type="number" className="erp-form-input" required value={markForm.marks_obtained || 0} onChange={(e) => setMarkForm({ ...markForm, marks_obtained: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Max Marks *</label><input type="number" className="erp-form-input" required value={markForm.max_marks || 100} onChange={(e) => setMarkForm({ ...markForm, max_marks: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Grade</label><input className="erp-form-input" value={markForm.grade || ''} onChange={(e) => setMarkForm({ ...markForm, grade: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Result Status *</label><SearchableSelect options={examStatuses} value={markForm.status_code || ''} onChange={(val) => setMarkForm({ ...markForm, status_code: val })} /></div>
        </form>
      </div>
    );
  }

  // FULL-PAGE PRINTABLE REPORT CARD
  if (viewMode === 'REPORT' && reportStudent) {
    const stuMarks = examMarks.filter((m) => m.tenant_id === activeTenantId && m.student_id === reportStudent.id);
    const totalObt = stuMarks.reduce((acc, m) => acc + Number(m.marks_obtained || 0), 0);
    const totalMax = stuMarks.reduce((acc, m) => acc + Number(m.max_marks || 0), 0);
    const pct = totalMax > 0 ? ((totalObt / totalMax) * 100).toFixed(1) : '0.0';
    const progName = programs.find((p) => p.id === reportStudent.program_id)?.name || '-';
    const divName = divisions.find((d) => d.id === reportStudent.division_id)?.name || '-';

    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
            <ArrowLeft size={14} /> Back to Marks
          </button>
          <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print Report Card
          </button>
        </div>

        <div className="receipt-sheet">
          <div className="receipt-header">
            <div>
              <h2 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>{activeInstitution?.name}</h2>
              <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>
                {activeInstitution?.city}, {activeInstitution?.state} • Academic Progress Report Card
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className="erp-status-pill pill-blue">Overall: {pct}%</span>
            </div>
          </div>

          <div className="receipt-meta-grid">
            <div><strong>Student Name:</strong> {reportStudent.full_name}</div>
            <div><strong>Admission No:</strong> {reportStudent.admission_no}</div>
            <div><strong>{activeInstitution?.program_label || 'Class'}:</strong> {progName} ({divName})</div>
            <div><strong>Roll No:</strong> {reportStudent.roll_no}</div>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Subject</th>
                  <th style={{ textAlign: 'right' }}>Obtained</th>
                  <th style={{ textAlign: 'right' }}>Max Marks</th>
                  <th>Grade</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {stuMarks.map((m) => (
                  <tr key={m.id}>
                    <td>{m.exam_name}</td>
                    <td><strong>{tenantSubjects.find((s) => s.id === m.subject_id)?.name || m.subject_id}</strong></td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{m.marks_obtained}</td>
                    <td style={{ textAlign: 'right' }}>{m.max_marks}</td>
                    <td><span className="erp-status-pill pill-purple">{m.grade}</span></td>
                    <td><StatusBadge moduleKey="EXAM" statusCode={m.status_code} /></td>
                  </tr>
                ))}
                <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                  <td colSpan={2}>Grand Total</td>
                  <td style={{ textAlign: 'right' }}>{totalObt}</td>
                  <td style={{ textAlign: 'right' }}>{totalMax}</td>
                  <td colSpan={2}>Percentage: {pct}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Award size={18} color="#0284c7" />
          Examinations — Schedule, Marks &amp; Report Cards
        </h2>
      </div>

      <div className="erp-tabs">
        <button
          type="button"
          className={`erp-tab-btn ${subTab === 'schedules' ? 'active' : ''}`}
          onClick={() => { setSubTab('schedules'); setStatusFilter(''); setPage(1); setSearch(''); }}
        >
          Exam Schedule &amp; Date Sheet ({filteredSchedules.length})
        </button>
        <button
          type="button"
          className={`erp-tab-btn ${subTab === 'marks' ? 'active' : ''}`}
          onClick={() => { setSubTab('marks'); setStatusFilter(''); setPage(1); setSearch(''); }}
        >
          Marks Entry &amp; Results ({filteredMarks.length})
        </button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={subTab === 'schedules' ? 'Search exam, subject, hall...' : 'Search student, subject, exam...'}
        statusOptions={subTab === 'schedules' ? schedStatuses : examStatuses}
        statusValue={statusFilter}
        onStatusChange={(val) => { setStatusFilter(val); setPage(1); }}
        actionLabel={canEdit ? (subTab === 'schedules' ? 'Schedule Exam' : 'Enter Marks') : ''}
        onAction={canEdit ? (subTab === 'schedules' ? openAddSchedule : openAddMark) : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'schedules' ? (
              <tr>
                <th>Exam</th>
                <th>{activeInstitution?.program_label || 'Class'}</th>
                <th>Subject</th>
                <th>Date</th>
                <th>Time</th>
                <th>Room</th>
                <th>Max / Pass</th>
                <th>Status</th>
              </tr>
            ) : (
              <tr>
                <th>Exam</th>
                <th>Student</th>
                <th>Subject</th>
                <th>Marks</th>
                <th>Grade</th>
                <th>Result</th>
                <th style={{ textAlign: 'right' }}>Report</th>
              </tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={8} className="erp-empty-cell">No examination records found.</td></tr>
            ) : subTab === 'schedules' ? (
              paginatedRows.map((es) => (
                <tr key={es.id}>
                  <td><strong>{es.exam_name}</strong></td>
                  <td>{tenantPrograms.find((p) => p.id === es.program_id)?.name || '-'}</td>
                  <td>{tenantSubjects.find((s) => s.id === es.subject_id)?.name || '-'}</td>
                  <td>{es.exam_date}</td>
                  <td>{es.time_slot}</td>
                  <td>{es.room}</td>
                  <td>{es.max_marks} / {es.passing_marks}</td>
                  <td><StatusBadge moduleKey="EXAM_SCHEDULE" statusCode={es.status_code} /></td>
                </tr>
              ))
            ) : (
              paginatedRows.map((row) => {
                const stu = tenantStudents.find((s) => s.id === row.student_id);
                const sub = tenantSubjects.find((s) => s.id === row.subject_id);
                return (
                  <tr key={row.id}>
                    <td><strong>{row.exam_name}</strong></td>
                    <td>{stu?.full_name || row.student_id}</td>
                    <td>{sub?.name || row.subject_id}</td>
                    <td><strong>{row.marks_obtained}</strong> / {row.max_marks}</td>
                    <td><span className="erp-status-pill pill-purple">{row.grade}</span></td>
                    <td><StatusBadge moduleKey="EXAM" statusCode={row.status_code} /></td>
                    <td>
                      <div className="erp-actions-group">
                        <button
                          type="button"
                          className="erp-btn-icon btn-view"
                          title="Open Full-Page Report Card"
                          onClick={() => {
                            setReportStudent(stu);
                            setViewMode('REPORT');
                          }}
                        >
                          <Eye size={14} />
                        </button>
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
    </div>
  );
}
