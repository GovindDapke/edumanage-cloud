import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Download, Edit3, Eye, FileText, Layers, Printer, Save, ShieldAlert, Sparkles, Ticket, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EXAM_TYPES } from '../data/seedData';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { downloadExcelTemplate, exportToExcel, parseExcelFile } from '../utils/excel';
import { confirmAction, confirmPinDelete, showError, showSuccess, showToast } from '../utils/swal';

function computeAutoGrade(marks, maxMarks) {
  const pct = maxMarks > 0 ? (Number(marks) / Number(maxMarks)) * 100 : 0;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 35) return 'D';
  return 'F';
}

function resolveExamType(row) {
  if (row?.exam_type) return row.exam_type;
  const name = (row?.exam_name || '').toLowerCase();
  if (name.includes('month')) return 'MONTHLY';
  if (name.includes('unit') || name.includes('weekly')) return 'UNIT_TEST';
  if (name.includes('sem')) return 'SEMESTER';
  if (name.includes('annual') || name.includes('final') || name.includes('year')) return 'YEARLY';
  return 'MID_TERM';
}

function getExamTypeLabel(code) {
  return EXAM_TYPES.find((t) => t.value === code)?.label || code || 'Exam';
}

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
    questionPapers,
    setQuestionPapers,
    examDuties,
    setExamDuties,
    malpracticeLogs,
    setMalpracticeLogs,
    getStatusOptions,
    hasPermission,
    logActivity,
    moveToRecycleBin,
  } = useApp();

  const [subTab, setSubTab] = useState('marks'); // 'marks' | 'schedules' | 'papers' | 'duties' | 'malpractice'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'ADD_SCHED' | 'ADD_MARK' | 'BULK_MARKS' | 'IMPORT_MARKS' | 'REPORT' | 'HALL_TICKET' | 'BATCH_PRINT' | 'QP_FORM' | 'DUTY_FORM' | 'MAL_FORM'
  const [batchPrintType, setBatchPrintType] = useState('REPORT'); // 'REPORT' | 'ADMIT'
  const [qpForm, setQpForm] = useState({});
  const [dutyForm, setDutyForm] = useState({});
  const [malForm, setMalForm] = useState({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [examTypeFilter, setExamTypeFilter] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [reportExamType, setReportExamType] = useState('');
  const [reportTemplate, setReportTemplate] = useState('CLASSIC_BLUE');
  const [importRows, setImportRows] = useState([]);
  const [importFileName, setImportFileName] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [editingSchedId, setEditingSchedId] = useState(null);
  const [editingMarkId, setEditingMarkId] = useState(null);
  const [markForm, setMarkForm] = useState({});
  const [schedForm, setSchedForm] = useState({});
  const [reportStudent, setReportStudent] = useState(null);
  const [ticketStudentId, setTicketStudentId] = useState('');
  const [bulkMeta, setBulkMeta] = useState({
    exam_type: 'MONTHLY',
    exam_name: 'December Monthly Test 2026',
    program_id: '',
    subject_id: '',
    max_marks: 25,
    passing_marks: 9,
  });
  const [bulkScores, setBulkScores] = useState({});

  const canEdit = hasPermission('exams', 'create') || hasPermission('exams', 'edit');
  const canDelete = hasPermission('exams', 'delete');
  const canApproveMarks = ['SUPER_ADMIN', 'TENANT_ADMIN', 'PRINCIPAL', 'TEACHER', 'EXAMINER'].includes(currentUser?.role);
  const examStatuses = getStatusOptions(activeTenantId, 'EXAM', true);
  const schedStatuses = getStatusOptions(activeTenantId, 'EXAM_SCHEDULE', true);

  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantSubjects = subjects.filter((s) => s.tenant_id === activeTenantId && s.is_active);

  const filteredSchedules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return examSchedules
      .filter((es) => es.tenant_id === activeTenantId)
      .filter((es) => !examTypeFilter || resolveExamType(es) === examTypeFilter)
      .filter((es) => !programFilter || es.program_id === programFilter)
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
  }, [examSchedules, activeTenantId, examTypeFilter, programFilter, tenantSubjects, tenantPrograms, search, statusFilter]);

  const filteredMarks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const isRestrictedViewer = ['STUDENT', 'PARENT'].includes(currentUser?.role);
    return examMarks
      .filter((m) => m.tenant_id === activeTenantId)
      .filter((m) => (!isRestrictedViewer || m.approval_status !== 'PENDING_APPROVAL'))
      .filter((m) => {
        if (currentUser?.role === 'STUDENT') return m.student_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return m.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        return true;
      })
      .filter((m) => !examTypeFilter || resolveExamType(m) === examTypeFilter)
      .filter((m) => !programFilter || m.program_id === programFilter)
      .filter((m) => {
        const stuName = tenantStudents.find((s) => s.id === m.student_id)?.full_name || '';
        const subName = tenantSubjects.find((s) => s.id === m.subject_id)?.name || '';
        const matchQ = !q || stuName.toLowerCase().includes(q) || subName.toLowerCase().includes(q) || m.exam_name.toLowerCase().includes(q);
        const matchStatus = !statusFilter || m.status_code === statusFilter;
        return matchQ && matchStatus;
      });
  }, [examMarks, activeTenantId, currentUser, selectedChildId, examTypeFilter, programFilter, tenantStudents, tenantSubjects, search, statusFilter]);

  const tenantPapers = (questionPapers || []).filter((q) => q.tenant_id === activeTenantId);
  const tenantDuties = (examDuties || []).filter((d) => d.tenant_id === activeTenantId);
  const tenantMalpractice = (malpracticeLogs || []).filter((m) => m.tenant_id === activeTenantId);
  const gradingMode = activeInstitution?.grading_mode || 'BOTH';

  const studentRankMap = useMemo(() => {
    const scores = tenantStudents.map((stu) => {
      const sMarks = examMarks.filter((m) => m.tenant_id === activeTenantId && m.student_id === stu.id && m.approval_status !== 'PENDING_APPROVAL');
      const obt = sMarks.reduce((a, m) => a + Number(m.marks_obtained || 0), 0);
      const maxM = sMarks.reduce((a, m) => a + Number(m.max_marks || 0), 0);
      return { id: stu.id, pct: maxM > 0 ? (obt / maxM) * 100 : -1 };
    });
    scores.sort((a, b) => b.pct - a.pct);
    const map = {};
    scores.forEach((s, i) => {
      map[s.id] = s.pct >= 0 ? i + 1 : '-';
    });
    return map;
  }, [tenantStudents, examMarks, activeTenantId]);

  const activeList =
    subTab === 'schedules'
      ? filteredSchedules
      : subTab === 'papers'
      ? tenantPapers
      : subTab === 'duties'
      ? tenantDuties
      : subTab === 'malpractice'
      ? tenantMalpractice
      : filteredMarks;
  const { rows: paginatedRows, safePage } = paginateItems(activeList, page, pageSize);

  const openAddQp = () => {
    setQpForm({ exam_name: 'Final Term Examination 2026', program_id: tenantPrograms[0]?.id || '', subject_id: tenantSubjects[0]?.id || '', file_name: '', instructions: 'Closed book exam.', format_verified: false });
    setViewMode('QP_FORM');
  };

  const saveQp = (e) => {
    e.preventDefault();
    setQuestionPapers((prev) => [{ ...qpForm, id: `QP-${Date.now()}`, tenant_id: activeTenantId, uploaded_by: currentUser?.name || 'Examiner', uploaded_at: new Date().toISOString().slice(0, 10) }, ...prev]);
    logActivity('Examinations', 'Question Paper Uploaded', qpForm.file_name || qpForm.exam_name);
    showSuccess('Question Paper Added');
    setSubTab('papers');
    setViewMode('LIST');
  };

  const toggleVerifyQp = (qp) => {
    setQuestionPapers((prev) => prev.map((q) => (q.id === qp.id ? { ...q, format_verified: !q.format_verified } : q)));
    showToast(qp.format_verified ? 'Verification reset' : 'Paper format verified & sealed', 'success');
  };

  const openAddDuty = () => {
    setDutyForm({ exam_name: 'Final Term Examination 2026', exam_date: '2026-12-15', time_slot: '09:30 AM - 12:30 PM', room: 'Exam Hall A', roll_range: '10A-01 to 10A-30', invigilator: currentUser?.name || 'Teacher', status: 'ASSIGNED' });
    setViewMode('DUTY_FORM');
  };

  const saveDuty = (e) => {
    e.preventDefault();
    setExamDuties((prev) => [{ ...dutyForm, id: `ED-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
    logActivity('Examinations', 'Exam Duty & Seating Assigned', `${dutyForm.room} (${dutyForm.roll_range})`);
    showSuccess('Exam Duty & Seating Assigned');
    setSubTab('duties');
    setViewMode('LIST');
  };

  const openAddMal = () => {
    setMalForm({ student_id: tenantStudents[0]?.id || '', exam_name: 'Mid-Term Exam 2026', date: new Date().toISOString().slice(0, 10), room: 'Hall A', description: '', action_taken: 'Pending Principal Review', status: 'OPEN' });
    setViewMode('MAL_FORM');
  };

  const saveMal = (e) => {
    e.preventDefault();
    setMalpracticeLogs((prev) => [{ ...malForm, id: `MAL-${Date.now()}`, tenant_id: activeTenantId, reported_by: currentUser?.name || 'Invigilator' }, ...prev]);
    logActivity('Examinations', 'Malpractice Incident Logged', malForm.description);
    showSuccess('Malpractice Report Logged');
    setSubTab('malpractice');
    setViewMode('LIST');
  };

  const openAddSchedule = () => {
    setEditingSchedId(null);
    setSchedForm({
      exam_type: 'MID_TERM',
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

  const openEditSchedule = (es) => {
    setEditingSchedId(es.id);
    setSchedForm({ ...es, exam_type: resolveExamType(es) });
    setViewMode('ADD_SCHED');
  };

  const saveSchedule = (e) => {
    e.preventDefault();
    if (editingSchedId) {
      setExamSchedules((prev) => prev.map((item) => (item.id === editingSchedId ? { ...item, ...schedForm } : item)));
      showSuccess('Exam Schedule Updated');
    } else {
      setExamSchedules((prev) => [{ ...schedForm, id: `ES-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      showSuccess('Exam Schedule Created');
    }
    setViewMode('LIST');
  };

  const deleteSchedule = async (es) => {
    const ok = await confirmAction({
      title: `Delete "${es.exam_name}"?`,
      text: 'This exam schedule slot will be moved to the 15-day Recycle Bin.',
      confirmButtonText: 'Yes, Delete',
      confirmButtonColor: '#ef4444',
    });
    if (!ok) return;
    moveToRecycleBin('Exam Schedule', es.exam_name, es);
    setExamSchedules((prev) => prev.filter((item) => item.id !== es.id));
    showToast('Schedule moved to Recycle Bin', 'warning');
  };

  const openAddMark = () => {
    setEditingMarkId(null);
    setMarkForm({
      exam_type: 'MONTHLY',
      exam_name: 'December Monthly Test 2026',
      student_id: tenantStudents[0]?.id || '',
      subject_id: tenantSubjects[0]?.id || '',
      marks_obtained: 22,
      max_marks: 25,
      grade: 'A',
      status_code: examStatuses[0]?.value || 'PASS',
      approval_status: 'PENDING_APPROVAL',
    });
    setViewMode('ADD_MARK');
  };

  const openEditMark = (row) => {
    setEditingMarkId(row.id);
    setMarkForm({ ...row, exam_type: resolveExamType(row) });
    setViewMode('ADD_MARK');
  };

  const saveMark = (e) => {
    e.preventDefault();
    const stu = tenantStudents.find((s) => s.id === markForm.student_id);
    if (editingMarkId) {
      setExamMarks((prev) =>
        prev.map((m) =>
          m.id === editingMarkId ? { ...m, ...markForm, program_id: stu?.program_id || m.program_id } : m
        )
      );
      logActivity('Examinations', 'Marks Updated', `${stu?.full_name || markForm.student_id} — ${markForm.exam_name}`);
      showSuccess('Exam Marks Updated');
    } else {
      setExamMarks((prev) => [
        {
          ...markForm,
          approval_status: markForm.approval_status || 'PENDING_APPROVAL',
          id: `EXM-${Date.now()}`,
          tenant_id: activeTenantId,
          program_id: stu?.program_id || '',
        },
        ...prev,
      ]);
      logActivity('Examinations', 'Marks Recorded', `${stu?.full_name || markForm.student_id} — ${markForm.exam_name}`);
      showSuccess('Exam Marks Recorded', 'Marked as Pending Principal/Examiner Approval.');
    }
    setViewMode('LIST');
  };

  const deleteMark = async (row) => {
    const ok = await confirmPinDelete(`Delete marks for "${row.exam_name}"?`, activeInstitution?.delete_pin || '1234');
    if (!ok) return;
    moveToRecycleBin('Exam Marks', `${row.exam_name} (${row.student_id})`, row);
    setExamMarks((prev) => prev.filter((m) => m.id !== row.id));
    showToast('Marks entry moved to Recycle Bin', 'warning');
  };

  const approveMark = (row) => {
    setExamMarks((prev) =>
      prev.map((m) =>
        m.id === row.id ? { ...m, approval_status: 'APPROVED', approved_by: currentUser?.full_name || 'Principal' } : m
      )
    );
    logActivity('Examinations', 'Marks Approved', `${row.exam_name} (${row.student_id})`);
    showToast('Marks approved for student report cards', 'success');
  };

  const pendingApprovalCount = filteredMarks.filter((m) => m.approval_status === 'PENDING_APPROVAL').length;

  const approveAllMarks = async () => {
    if (pendingApprovalCount === 0) return;
    const ok = await confirmAction({
      title: `Approve ${pendingApprovalCount} pending mark(s)?`,
      text: 'Approved marks become visible to students and parents on report cards.',
      confirmButtonText: 'Approve All Marks',
      confirmButtonColor: '#059669',
    });
    if (!ok) return;
    const pendingIds = new Set(filteredMarks.filter((m) => m.approval_status === 'PENDING_APPROVAL').map((m) => m.id));
    setExamMarks((prev) =>
      prev.map((m) =>
        pendingIds.has(m.id) ? { ...m, approval_status: 'APPROVED', approved_by: currentUser?.full_name || 'Principal' } : m
      )
    );
    logActivity('Examinations', 'Bulk Marks Approved', `Approved ${pendingIds.size} mark entries.`);
    showSuccess('All Pending Marks Approved', `${pendingIds.size} entries published to portals.`);
  };

  const applyGraceMarks = (row) => {
    const maxM = Number(row.max_marks || 100);
    const updated = Math.min(maxM, Number(row.marks_obtained || 0) + 5);
    const pct = maxM > 0 ? (updated / maxM) * 100 : 0;
    const passCode = examStatuses.find((s) => s.value === 'PASS')?.value || 'PASS';
    const failCode = examStatuses.find((s) => s.value === 'FAIL')?.value || 'FAIL';
    setExamMarks((prev) =>
      prev.map((m) =>
        m.id === row.id
          ? {
              ...m,
              marks_obtained: updated,
              grade: computeAutoGrade(updated, maxM),
              status_code: pct >= 35 ? passCode : failCode,
              grace_applied: true,
            }
          : m
      )
    );
    logActivity('Examinations', 'Grace Marks Applied (+5)', `${row.exam_name} (${row.student_id})`);
    showToast(`Applied +5 grace marks (${updated}/${maxM})`, 'info');
  };

  const handleDownloadMarksTemplate = () => {
    downloadExcelTemplate({
      filename: `${activeInstitution?.code || activeTenantId}_Marks_Import_Template.xlsx`,
      sheetName: 'Marks_Upload',
      columns: [
        { header: 'Admission No', sample: tenantStudents[0]?.admission_no || 'ABC-2026-001' },
        { header: 'Exam Type', sample: 'MONTHLY' },
        { header: 'Exam Name', sample: 'December Monthly Test 2026' },
        { header: 'Subject', sample: tenantSubjects[0]?.name || 'Mathematics' },
        { header: 'Marks Obtained', sample: 23 },
        { header: 'Max Marks', sample: 25 },
      ],
    });
    showToast('Sample marks Excel template downloaded', 'info');
  };

  const handleMarksImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { rows } = await parseExcelFile(file);
      if (!rows || rows.length === 0) {
        showError('Empty File', 'No rows detected in the uploaded Excel or CSV sheet.');
        return;
      }
      const passCode = examStatuses.find((s) => s.value === 'PASS')?.value || 'PASS';
      const failCode = examStatuses.find((s) => s.value === 'FAIL')?.value || 'FAIL';
      const mapped = rows.map((r, idx) => {
        const adm = String(r['Admission No'] || r['admission_no'] || '').trim().toLowerCase();
        const stu =
          tenantStudents.find((s) => s.admission_no.toLowerCase() === adm || s.full_name.toLowerCase() === adm) ||
          tenantStudents[0];
        const subRaw = String(r['Subject'] || r['subject'] || '').trim().toLowerCase();
        const sub = tenantSubjects.find((s) => s.name.toLowerCase() === subRaw || s.code?.toLowerCase() === subRaw) || tenantSubjects[0];
        const obtained = Number(r['Marks Obtained'] ?? r['marks_obtained'] ?? 0);
        const maxM = Number(r['Max Marks'] ?? r['max_marks'] ?? 100);
        const pct = maxM > 0 ? (obtained / maxM) * 100 : 0;
        return {
          id: `EXM-IMP-${Date.now()}-${idx}`,
          tenant_id: activeTenantId,
          exam_type: String(r['Exam Type'] || 'MONTHLY').trim(),
          exam_name: String(r['Exam Name'] || 'Imported Assessment 2026').trim(),
          student_id: stu?.id || '',
          student_label: stu?.full_name || adm || '-',
          program_id: stu?.program_id || '',
          subject_id: sub?.id || '',
          subject_label: sub?.name || subRaw || '-',
          marks_obtained: obtained,
          max_marks: maxM,
          grade: computeAutoGrade(obtained, maxM),
          status_code: pct >= 35 ? passCode : failCode,
          approval_status: 'PENDING_APPROVAL',
        };
      });
      setImportRows(mapped);
      setImportFileName(file.name);
      showToast(`Parsed ${mapped.length} mark row(s)`, 'success');
    } catch (err) {
      showError('Parse Failed', err?.message || 'Unable to parse uploaded file.');
    }
  };

  const confirmMarksImport = () => {
    if (importRows.length === 0) return;
    const cleanRows = importRows.map(({ student_label, subject_label, ...rest }) => rest);
    setExamMarks((prev) => [...cleanRows, ...prev]);
    logActivity('Examinations', 'Excel Marks Imported', `${cleanRows.length} records from ${importFileName}`);
    showSuccess('Marks Imported', `Added ${cleanRows.length} evaluation record(s) (Pending Approval).`);
    setImportRows([]);
    setImportFileName('');
    setSubTab('marks');
    setViewMode('LIST');
  };

  const openBulkMarks = () => {
    const defaultProg = programFilter || tenantPrograms[0]?.id || '';
    const defaultSub = tenantSubjects.find((s) => s.program_id === defaultProg)?.id || tenantSubjects[0]?.id || '';
    const nextMeta = {
      exam_type: examTypeFilter || 'MONTHLY',
      exam_name: 'Monthly Assessment 2026',
      program_id: defaultProg,
      subject_id: defaultSub,
      max_marks: 25,
      passing_marks: 9,
    };
    const initScores = {};
    tenantStudents
      .filter((s) => !defaultProg || s.program_id === defaultProg)
      .forEach((s) => {
        initScores[s.id] = 20;
      });
    setBulkMeta(nextMeta);
    setBulkScores(initScores);
    setViewMode('BULK_MARKS');
  };

  const handleSaveBulkMarks = (e) => {
    e.preventDefault();
    const classStudents = tenantStudents.filter(
      (s) => !bulkMeta.program_id || s.program_id === bulkMeta.program_id
    );
    if (classStudents.length === 0) {
      showError('No Students', 'No students enrolled in this class.');
      return;
    }
    const passCode = examStatuses.find((s) => s.value === 'PASS')?.value || examStatuses[0]?.value || 'PASS';
    const failCode = examStatuses.find((s) => s.value === 'FAIL')?.value || 'FAIL';
    const baseId = Date.now();

    const newRows = classStudents.map((stu, idx) => {
      const obtained = Number(bulkScores[stu.id] ?? 0);
      const passed = obtained >= Number(bulkMeta.passing_marks || 35);
      return {
        id: `EXM-${baseId}-${idx}`,
        tenant_id: activeTenantId,
        exam_type: bulkMeta.exam_type,
        exam_name: bulkMeta.exam_name.trim(),
        student_id: stu.id,
        program_id: stu.program_id,
        subject_id: bulkMeta.subject_id,
        marks_obtained: obtained,
        max_marks: Number(bulkMeta.max_marks || 100),
        grade: computeAutoGrade(obtained, Number(bulkMeta.max_marks || 100)),
        status_code: passed ? passCode : failCode,
      };
    });

    const targetIds = new Set(classStudents.map((s) => s.id));
    setExamMarks((prev) => [
      ...newRows,
      ...prev.filter(
        (m) =>
          !(
            m.tenant_id === activeTenantId &&
            m.subject_id === bulkMeta.subject_id &&
            m.exam_name.toLowerCase() === bulkMeta.exam_name.trim().toLowerCase() &&
            targetIds.has(m.student_id)
          )
      ),
    ]);
    showSuccess('Bulk Marks Saved', `Recorded ${newRows.length} student evaluation(s).`);
    setSubTab('marks');
    setViewMode('LIST');
  };

  const handleExportMarks = () => {
    if (filteredMarks.length === 0) {
      showError('No Marks', 'No exam marks to export.');
      return;
    }
    exportToExcel({
      filename: `${activeInstitution?.code || activeTenantId}_Exam_Marks.xlsx`,
      sheetName: 'Exam_Marks',
      columns: [
        { header: 'Exam Type', get: (m) => getExamTypeLabel(resolveExamType(m)) },
        { header: 'Exam Name', key: 'exam_name' },
        { header: activeInstitution?.program_label || 'Class', get: (m) => tenantPrograms.find((p) => p.id === m.program_id)?.name || '-' },
        { header: 'Student', get: (m) => tenantStudents.find((s) => s.id === m.student_id)?.full_name || m.student_id },
        { header: 'Subject', get: (m) => tenantSubjects.find((s) => s.id === m.subject_id)?.name || m.subject_id },
        { header: 'Obtained', key: 'marks_obtained' },
        { header: 'Max Marks', key: 'max_marks' },
        { header: 'Grade', key: 'grade' },
        { header: 'Result', key: 'status_code' },
      ],
      rows: filteredMarks,
    });
    showSuccess('Excel Exported');
  };

  if (viewMode === 'ADD_SCHED') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Exams
            </button>
            <h2 className="erp-card-title">{editingSchedId ? 'Edit Exam Schedule' : 'Schedule Examination'}</h2>
          </div>
          <button type="submit" form="sched-full-form" className="erp-btn-primary"><Save size={15} /> Save Schedule</button>
        </div>
        <form id="sched-full-form" onSubmit={saveSchedule} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Exam Type *</label><SearchableSelect options={EXAM_TYPES} value={schedForm.exam_type || 'MID_TERM'} onChange={(val) => setSchedForm({ ...schedForm, exam_type: val })} /></div>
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
            <h2 className="erp-card-title">{editingMarkId ? 'Edit Exam Marks' : 'Record Exam Marks'}</h2>
          </div>
          <button type="submit" form="exam-full-form" className="erp-btn-primary"><Save size={15} /> Save Marks</button>
        </div>
        <form id="exam-full-form" onSubmit={saveMark} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Exam Type *</label><SearchableSelect options={EXAM_TYPES} value={markForm.exam_type || 'MONTHLY'} onChange={(val) => setMarkForm({ ...markForm, exam_type: val })} /></div>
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

  if (viewMode === 'BULK_MARKS') {
    const classStudents = tenantStudents.filter(
      (s) => !bulkMeta.program_id || s.program_id === bulkMeta.program_id
    );
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Exams
            </button>
            <h2 className="erp-card-title">Bulk Subject Marks Entry Grid</h2>
          </div>
          <button type="submit" form="bulk-marks-form" className="erp-btn-primary">
            <Save size={15} /> Save Marks ({classStudents.length})
          </button>
        </div>

        <form id="bulk-marks-form" onSubmit={handleSaveBulkMarks}>
          <div className="erp-form-grid" style={{ marginBottom: 16 }}>
            <div className="erp-form-group">
              <label className="erp-form-label">Exam Type *</label>
              <SearchableSelect options={EXAM_TYPES} value={bulkMeta.exam_type} onChange={(val) => setBulkMeta({ ...bulkMeta, exam_type: val })} />
            </div>
            <div className="erp-form-group"><label className="erp-form-label">Exam Title *</label><input className="erp-form-input" required value={bulkMeta.exam_name} onChange={(e) => setBulkMeta({ ...bulkMeta, exam_name: e.target.value })} /></div>
            <div className="erp-form-group">
              <label className="erp-form-label">{activeInstitution?.program_label || 'Class'} *</label>
              <SearchableSelect
                options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))}
                value={bulkMeta.program_id}
                onChange={(val) => setBulkMeta({ ...bulkMeta, program_id: val })}
              />
            </div>
            <div className="erp-form-group">
              <label className="erp-form-label">Subject *</label>
              <SearchableSelect
                options={tenantSubjects.map((s) => ({ value: s.id, label: s.name }))}
                value={bulkMeta.subject_id}
                onChange={(val) => setBulkMeta({ ...bulkMeta, subject_id: val })}
              />
            </div>
            <div className="erp-form-group"><label className="erp-form-label">Max Marks *</label><input type="number" min={1} className="erp-form-input" required value={bulkMeta.max_marks} onChange={(e) => setBulkMeta({ ...bulkMeta, max_marks: Number(e.target.value) })} /></div>
            <div className="erp-form-group"><label className="erp-form-label">Passing Marks *</label><input type="number" min={0} className="erp-form-input" required value={bulkMeta.passing_marks} onChange={(e) => setBulkMeta({ ...bulkMeta, passing_marks: Number(e.target.value) })} /></div>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Admission No</th>
                  <th>Student Name</th>
                  <th>Marks Obtained (/{bulkMeta.max_marks})</th>
                  <th>Auto Grade</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.length === 0 ? (
                  <tr><td colSpan={6} className="erp-empty-cell">No students found in selected class.</td></tr>
                ) : (
                  classStudents.map((stu) => {
                    const val = bulkScores[stu.id] ?? 0;
                    const grade = computeAutoGrade(val, bulkMeta.max_marks);
                    const passed = Number(val) >= Number(bulkMeta.passing_marks || 35);
                    return (
                      <tr key={stu.id}>
                        <td><strong>{stu.roll_no}</strong></td>
                        <td><code>{stu.admission_no}</code></td>
                        <td><strong>{stu.full_name}</strong></td>
                        <td style={{ maxWidth: 150 }}>
                          <input
                            type="number"
                            min={0}
                            max={bulkMeta.max_marks}
                            className="erp-form-input"
                            value={val}
                            onChange={(e) =>
                              setBulkScores((prev) => ({ ...prev, [stu.id]: Number(e.target.value) }))
                            }
                          />
                        </td>
                        <td><span className="erp-status-pill pill-purple">{grade}</span></td>
                        <td>
                          <span className={`erp-badge ${passed ? 'badge-green' : 'badge-red'}`}>
                            {passed ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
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

  if (viewMode === 'HALL_TICKET') {
    const activeStu =
      tenantStudents.find((s) => s.id === ticketStudentId) ||
      (currentUser?.role === 'STUDENT' ? tenantStudents.find((s) => s.id === currentUser.student_id) : null) ||
      (currentUser?.role === 'PARENT' ? tenantStudents.find((s) => s.id === (selectedChildId || currentUser.child_ids?.[0])) : null) ||
      tenantStudents[0];
    const stuSchedules = examSchedules.filter(
      (es) => es.tenant_id === activeTenantId && (!activeStu?.program_id || es.program_id === activeStu.program_id)
    );
    const progName = programs.find((p) => p.id === activeStu?.program_id)?.name || '-';
    const divName = divisions.find((d) => d.id === activeStu?.division_id)?.name || '-';

    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Exams
            </button>
            <h2 className="erp-card-title">Examination Admit Card</h2>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {!['STUDENT', 'PARENT'].includes(currentUser?.role) && (
              <div style={{ minWidth: 220 }}>
                <SearchableSelect
                  options={tenantStudents.map((s) => ({ value: s.id, label: `${s.full_name} (${s.roll_no})` }))}
                  value={activeStu?.id || ''}
                  onChange={setTicketStudentId}
                />
              </div>
            )}
            <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print Admit Card
            </button>
          </div>
        </div>

        {activeStu && (
          <div className="receipt-sheet">
            <div className="receipt-header">
              <div>
                <h2 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>{activeInstitution?.name}</h2>
                <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>
                  {activeInstitution?.city}, {activeInstitution?.state} • EXAMINATION HALL TICKET / ADMIT CARD
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <code style={{ fontSize: 14, fontWeight: 800, color: '#0284c7' }}>HT-{activeStu.admission_no}</code>
                <div style={{ fontSize: 12, color: '#059669', fontWeight: 700, marginTop: 4 }}>ELIGIBLE FOR EXAM</div>
              </div>
            </div>

            <div className="receipt-meta-grid">
              <div><strong>Candidate Name:</strong> {activeStu.full_name}</div>
              <div><strong>Roll No:</strong> {activeStu.roll_no}</div>
              <div><strong>Admission No:</strong> {activeStu.admission_no}</div>
              <div><strong>{activeInstitution?.program_label || 'Class'}:</strong> {progName} ({divName})</div>
              <div><strong>Parent / Guardian:</strong> {activeStu.parent_name}</div>
              <div><strong>Contact Phone:</strong> {activeStu.parent_phone}</div>
            </div>

            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Exam Name</th>
                    <th>Subject</th>
                    <th>Exam Date</th>
                    <th>Time Slot</th>
                    <th>Hall / Room</th>
                  </tr>
                </thead>
                <tbody>
                  {stuSchedules.length === 0 ? (
                    <tr><td colSpan={6} className="erp-empty-cell">No exam schedules found for {progName}.</td></tr>
                  ) : (
                    stuSchedules.map((es) => (
                      <tr key={es.id}>
                        <td><span className="erp-status-pill pill-blue">{getExamTypeLabel(resolveExamType(es))}</span></td>
                        <td><strong>{es.exam_name}</strong></td>
                        <td>{tenantSubjects.find((s) => s.id === es.subject_id)?.name || es.subject_id}</td>
                        <td>{es.exam_date}</td>
                        <td>{es.time_slot}</td>
                        <td>{es.room}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, paddingTop: 16, borderTop: '1px dashed #cbd5e1', fontSize: 12.5 }}>
              <div>Candidate Signature: ____________________</div>
              <div style={{ textAlign: 'right' }}><strong>Controller of Examinations / Principal</strong></div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (viewMode === 'IMPORT_MARKS') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Exams
            </button>
            <h2 className="erp-card-title">Bulk Exam Marks Import (Excel / CSV)</h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="erp-btn-secondary" onClick={handleDownloadMarksTemplate}>
              <Download size={15} /> Sample Excel Template
            </button>
            {importRows.length > 0 && (
              <button type="button" className="erp-btn-primary" onClick={confirmMarksImport}>
                <Save size={15} /> Import {importRows.length} Marks
              </button>
            )}
          </div>
        </div>

        <div style={{ padding: 20, border: '1.5px dashed #94a3b8', borderRadius: 12, background: '#f8fafc', marginBottom: 16 }}>
          <label className="form-label" style={{ display: 'block', marginBottom: 8 }}>
            Upload Marks Spreadsheet (.xlsx, .xls, .csv)
          </label>
          <input type="file" accept=".xlsx,.xls,.csv" onChange={handleMarksImportFile} className="erp-input" />
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>
            Expected columns: <code>Admission No</code>, <code>Exam Type</code>, <code>Exam Name</code>, <code>Subject</code>, <code>Marks Obtained</code>, <code>Max Marks</code>.
          </div>
        </div>

        {importRows.length > 0 && (
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Exam Name</th>
                  <th>Subject</th>
                  <th>Marks</th>
                  <th>Grade</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {importRows.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.student_label}</strong></td>
                    <td>{row.exam_name}</td>
                    <td>{row.subject_label}</td>
                    <td>{row.marks_obtained} / {row.max_marks}</td>
                    <td><span className="erp-status-pill pill-purple">{row.grade}</span></td>
                    <td><StatusBadge moduleKey="EXAM" statusCode={row.status_code} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (viewMode === 'QP_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Upload Subject Question Paper</h2>
          </div>
          <button type="submit" form="qp-form" className="erp-btn-primary"><Save size={15} /> Save Paper</button>
        </div>
        <form id="qp-form" onSubmit={saveQp} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Exam Title *</label><input className="erp-form-input" required value={qpForm.exam_name || ''} onChange={(e) => setQpForm({ ...qpForm, exam_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">{activeInstitution?.program_label || 'Class'} *</label><SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={qpForm.program_id || ''} onChange={(val) => setQpForm({ ...qpForm, program_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Subject *</label><SearchableSelect options={tenantSubjects.map((s) => ({ value: s.id, label: s.name }))} value={qpForm.subject_id || ''} onChange={(val) => setQpForm({ ...qpForm, subject_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Paper PDF / Doc File *</label><input type="file" accept=".pdf,.doc,.docx" className="erp-form-input" onChange={(e) => setQpForm({ ...qpForm, file_name: e.target.files?.[0]?.name || 'QuestionPaper.pdf' })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Exam Instructions</label><input className="erp-form-input" value={qpForm.instructions || ''} onChange={(e) => setQpForm({ ...qpForm, instructions: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'DUTY_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Assign Exam Invigilation Duty &amp; Seating Plan</h2>
          </div>
          <button type="submit" form="duty-form" className="erp-btn-primary"><Save size={15} /> Save Duty Plan</button>
        </div>
        <form id="duty-form" onSubmit={saveDuty} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Exam *</label><input className="erp-form-input" required value={dutyForm.exam_name || ''} onChange={(e) => setDutyForm({ ...dutyForm, exam_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Date *</label><input type="date" className="erp-form-input" required value={dutyForm.exam_date || ''} onChange={(e) => setDutyForm({ ...dutyForm, exam_date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Time Slot *</label><input className="erp-form-input" required value={dutyForm.time_slot || ''} onChange={(e) => setDutyForm({ ...dutyForm, time_slot: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Hall / Room *</label><input className="erp-form-input" required value={dutyForm.room || ''} onChange={(e) => setDutyForm({ ...dutyForm, room: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Roll No Range *</label><input className="erp-form-input" required value={dutyForm.roll_range || ''} onChange={(e) => setDutyForm({ ...dutyForm, roll_range: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Invigilator Name *</label><input className="erp-form-input" required value={dutyForm.invigilator || ''} onChange={(e) => setDutyForm({ ...dutyForm, invigilator: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'MAL_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Report Exam Malpractice Incident</h2>
          </div>
          <button type="submit" form="mal-form" className="erp-btn-primary"><Save size={15} /> Log Incident</button>
        </div>
        <form id="mal-form" onSubmit={saveMal} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={malForm.student_id || ''} onChange={(val) => setMalForm({ ...malForm, student_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Exam Name *</label><input className="erp-form-input" required value={malForm.exam_name || ''} onChange={(e) => setMalForm({ ...malForm, exam_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Date</label><input type="date" className="erp-form-input" value={malForm.date || ''} onChange={(e) => setMalForm({ ...malForm, date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Hall / Room</label><input className="erp-form-input" value={malForm.room || ''} onChange={(e) => setMalForm({ ...malForm, room: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Incident Details *</label><textarea rows={3} className="erp-form-textarea" required value={malForm.description || ''} onChange={(e) => setMalForm({ ...malForm, description: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Recommended Action</label><input className="erp-form-input" value={malForm.action_taken || ''} onChange={(e) => setMalForm({ ...malForm, action_taken: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'BATCH_PRINT') {
    const classStudents = tenantStudents.filter((s) => !programFilter || s.program_id === programFilter);
    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back to Exams</button>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className={`erp-btn-sm ${batchPrintType === 'REPORT' ? 'erp-btn-primary' : 'erp-btn-secondary'}`} onClick={() => setBatchPrintType('REPORT')}>
              All Report Cards ({classStudents.length})
            </button>
            <button type="button" className={`erp-btn-sm ${batchPrintType === 'ADMIT' ? 'erp-btn-primary' : 'erp-btn-secondary'}`} onClick={() => setBatchPrintType('ADMIT')}>
              All Admit Cards ({classStudents.length})
            </button>
            <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print All ({classStudents.length}) Sheets
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {classStudents.map((stu) => {
            const sMarks = examMarks.filter((m) => m.tenant_id === activeTenantId && m.student_id === stu.id);
            const obt = sMarks.reduce((a, m) => a + Number(m.marks_obtained || 0), 0);
            const maxM = sMarks.reduce((a, m) => a + Number(m.max_marks || 0), 0);
            const pct = maxM > 0 ? ((obt / maxM) * 100).toFixed(1) : '0.0';
            const rank = studentRankMap[stu.id] || '-';
            return (
              <div key={stu.id} className="receipt-sheet" style={{ borderTop: '5px solid #0284c7' }}>
                <div className="receipt-header">
                  <div>
                    <h3 style={{ margin: 0 }}>{activeInstitution?.name} — {batchPrintType === 'ADMIT' ? 'Hall Ticket / Admit Card' : 'Student Report Card'}</h3>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {stu.full_name} • Adm: {stu.admission_no} • Roll: {stu.roll_no} • {tenantPrograms.find((p) => p.id === stu.program_id)?.name || '-'}
                    </div>
                  </div>
                  {batchPrintType === 'REPORT' ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="erp-status-pill pill-purple">Rank #{rank}</span>
                      <span className="erp-status-pill pill-blue">{pct}%</span>
                    </div>
                  ) : (
                    <span className="erp-status-pill pill-green">Verified Candidate</span>
                  )}
                </div>
                {batchPrintType === 'REPORT' ? (
                  <div style={{ fontSize: 12.5 }}>
                    {sMarks.length === 0 ? 'No approved exam scores recorded yet.' : `${sMarks.length} subject evaluation(s) — Aggregate: ${obt} / ${maxM} (${pct}%)`}
                  </div>
                ) : (
                  <div style={{ fontSize: 12.5 }}>
                    {examSchedules.filter((es) => es.tenant_id === activeTenantId && es.program_id === stu.program_id).length} scheduled paper(s) • Hall Ticket Active
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // FULL-PAGE MULTI-EXAM PRINTABLE REPORT CARD
  if (viewMode === 'REPORT' && reportStudent) {
    const isRestrictedViewer = ['STUDENT', 'PARENT'].includes(currentUser?.role);
    const allStuMarks = examMarks
      .filter((m) => m.tenant_id === activeTenantId && m.student_id === reportStudent.id)
      .filter((m) => !isRestrictedViewer || m.approval_status !== 'PENDING_APPROVAL');
    const stuMarks = allStuMarks.filter((m) => !reportExamType || resolveExamType(m) === reportExamType);
    const totalObt = stuMarks.reduce((acc, m) => acc + Number(m.marks_obtained || 0), 0);
    const totalMax = stuMarks.reduce((acc, m) => acc + Number(m.max_marks || 0), 0);
    const pct = totalMax > 0 ? ((totalObt / totalMax) * 100).toFixed(1) : '0.0';
    const progName = programs.find((p) => p.id === reportStudent.program_id)?.name || '-';
    const divName = divisions.find((d) => d.id === reportStudent.division_id)?.name || '-';

    const termBreakdown = EXAM_TYPES.map((t) => {
      const termRows = allStuMarks.filter((m) => resolveExamType(m) === t.value);
      const tObt = termRows.reduce((a, m) => a + Number(m.marks_obtained || 0), 0);
      const tMax = termRows.reduce((a, m) => a + Number(m.max_marks || 0), 0);
      return {
        ...t,
        count: termRows.length,
        pct: tMax > 0 ? Math.round((tObt / tMax) * 100) : 0,
      };
    }).filter((t) => t.count > 0);

    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
            <ArrowLeft size={14} /> Back to Marks
          </button>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {!['STUDENT', 'PARENT'].includes(currentUser?.role) && (
              <div style={{ minWidth: 210 }}>
                <SearchableSelect
                  options={tenantStudents.map((s) => ({ value: s.id, label: `${s.full_name} (${s.roll_no})` }))}
                  value={reportStudent.id}
                  onChange={(id) => {
                    const nextStu = tenantStudents.find((s) => s.id === id);
                    if (nextStu) setReportStudent(nextStu);
                  }}
                />
              </div>
            )}
            <div style={{ minWidth: 185 }}>
              <SearchableSelect
                options={[{ value: '', label: 'All Exam Types' }, ...EXAM_TYPES]}
                value={reportExamType}
                onChange={setReportExamType}
              />
            </div>
            <div style={{ minWidth: 170 }}>
              <SearchableSelect
                options={[
                  { value: 'CLASSIC_BLUE', label: 'Classic Blue Template' },
                  { value: 'MODERN_ROYAL', label: 'Modern Royal Template' },
                  { value: 'MINIMAL_PRINT', label: 'Minimal Print Template' },
                ]}
                value={reportTemplate}
                onChange={setReportTemplate}
              />
            </div>
            <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print Report Card
            </button>
          </div>
        </div>

        <div
          className="receipt-sheet"
          style={{
            borderTop:
              reportTemplate === 'MODERN_ROYAL'
                ? '6px solid #7c3aed'
                : reportTemplate === 'MINIMAL_PRINT'
                ? '2px solid #0f172a'
                : '6px solid #0284c7',
            background: reportTemplate === 'MODERN_ROYAL' ? 'linear-gradient(180deg, #faf5ff 0%, #ffffff 140px)' : '#ffffff',
          }}
        >
          <div className="receipt-header">
            <div>
              <h2 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>{activeInstitution?.name}</h2>
              <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>
                {activeInstitution?.city}, {activeInstitution?.state} • {reportExamType ? getExamTypeLabel(reportExamType) : 'Consolidated Multi-Exam'} Report Card
              </div>
            </div>
            <div style={{ textAlign: 'right', display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <span className="erp-status-pill pill-purple">Class Rank: #{studentRankMap[reportStudent.id] || '-'}</span>
              {gradingMode !== 'GRADE' && <span className="erp-status-pill pill-blue">Overall: {pct}%</span>}
              {gradingMode === 'GRADE' && <span className="erp-status-pill pill-green">Grade: {computeAutoGrade(totalObt, totalMax)}</span>}
            </div>
          </div>

          <div className="receipt-meta-grid">
            <div><strong>Student Name:</strong> {reportStudent.full_name}</div>
            <div><strong>Admission No:</strong> {reportStudent.admission_no}</div>
            <div><strong>{activeInstitution?.program_label || 'Class'}:</strong> {progName} ({divName})</div>
            <div><strong>Roll No:</strong> {reportStudent.roll_no}</div>
          </div>

          {termBreakdown.length > 0 && (
            <div className="modern-kpi-grid" style={{ marginBottom: 16 }}>
              {termBreakdown.map((term) => (
                <div
                  key={term.value}
                  className="modern-kpi-card"
                  style={{
                    cursor: 'pointer',
                    borderColor: reportExamType === term.value ? '#0284c7' : undefined,
                    background: reportExamType === term.value ? '#f0f9ff' : undefined,
                  }}
                  onClick={() => setReportExamType(reportExamType === term.value ? '' : term.value)}
                >
                  <div className="kpi-title-text">{term.label}</div>
                  <div className="kpi-value-text" style={{ fontSize: 22 }}>{term.pct}%</div>
                  <div style={{ fontSize: 11.5, color: '#64748b' }}>{term.count} subject evaluation(s)</div>
                </div>
              ))}
            </div>
          )}

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Exam Type</th>
                  <th>Exam</th>
                  <th>Subject</th>
                  <th style={{ textAlign: 'right' }}>Obtained</th>
                  <th style={{ textAlign: 'right' }}>Max Marks</th>
                  <th>Grade</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {stuMarks.length === 0 ? (
                  <tr><td colSpan={7} className="erp-empty-cell">No marks recorded for the selected exam filter.</td></tr>
                ) : (
                  <>
                    {stuMarks.map((m) => (
                      <tr key={m.id}>
                        <td><span className="erp-status-pill pill-blue">{getExamTypeLabel(resolveExamType(m))}</span></td>
                        <td>{m.exam_name}</td>
                        <td><strong>{tenantSubjects.find((s) => s.id === m.subject_id)?.name || m.subject_id}</strong></td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{m.marks_obtained}</td>
                        <td style={{ textAlign: 'right' }}>{m.max_marks}</td>
                        <td><span className="erp-status-pill pill-purple">{m.grade}</span></td>
                        <td><StatusBadge moduleKey="EXAM" statusCode={m.status_code} /></td>
                      </tr>
                    ))}
                    <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                      <td colSpan={3}>Grand Total</td>
                      <td style={{ textAlign: 'right' }}>{totalObt}</td>
                      <td style={{ textAlign: 'right' }}>{totalMax}</td>
                      <td colSpan={2}>Percentage: {pct}%</td>
                    </tr>
                  </>
                )}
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
          Examinations — Monthly, Unit Test, Semester &amp; Yearly Marks
        </h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={() => setViewMode('BATCH_PRINT')}
          >
            <Printer size={15} /> Batch Print All Cards &amp; Sheets
          </button>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={() => {
              setTicketStudentId(tenantStudents[0]?.id || '');
              setViewMode('HALL_TICKET');
            }}
          >
            <Ticket size={15} /> Admit Cards
          </button>
          <button type="button" className="erp-btn-secondary" onClick={handleExportMarks}>
            <Download size={15} /> Export Marks Excel
          </button>
          {canEdit && (
            <>
              <button type="button" className="erp-btn-secondary" onClick={() => setViewMode('IMPORT_MARKS')}>
                <Upload size={15} /> Import Excel
              </button>
              <button type="button" className="erp-btn-secondary" onClick={openBulkMarks}>
                <Layers size={15} /> Bulk Class Marks
              </button>
            </>
          )}
          {canApproveMarks && subTab === 'marks' && pendingApprovalCount > 0 && (
            <button type="button" className="erp-btn-primary" style={{ background: '#059669' }} onClick={approveAllMarks}>
              <CheckCircle2 size={15} /> Approve All ({pendingApprovalCount})
            </button>
          )}
        </div>
      </div>

      <div className="erp-tabs" style={{ flexWrap: 'wrap' }}>
        <button type="button" className={`erp-tab-btn ${subTab === 'marks' ? 'active' : ''}`} onClick={() => { setSubTab('marks'); setStatusFilter(''); setPage(1); setSearch(''); }}>
          Marks &amp; Multi-Exam Results ({filteredMarks.length})
        </button>
        <button type="button" className={`erp-tab-btn ${subTab === 'schedules' ? 'active' : ''}`} onClick={() => { setSubTab('schedules'); setStatusFilter(''); setPage(1); setSearch(''); }}>
          Exam Schedule &amp; Date Sheet ({filteredSchedules.length})
        </button>
        {!['STUDENT', 'PARENT'].includes(currentUser?.role) && (
          <>
            <button type="button" className={`erp-tab-btn ${subTab === 'papers' ? 'active' : ''}`} onClick={() => { setSubTab('papers'); setPage(1); }}>
              <FileText size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Question Papers ({tenantPapers.length})
            </button>
            <button type="button" className={`erp-tab-btn ${subTab === 'duties' ? 'active' : ''}`} onClick={() => { setSubTab('duties'); setPage(1); }}>
              Exam Duty &amp; Seating ({tenantDuties.length})
            </button>
            <button type="button" className={`erp-tab-btn ${subTab === 'malpractice' ? 'active' : ''}`} onClick={() => { setSubTab('malpractice'); setPage(1); }}>
              <ShieldAlert size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Malpractice Logs ({tenantMalpractice.length})
            </button>
          </>
        )}
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={subTab === 'schedules' ? 'Search exam, subject, hall...' : 'Search records...'}
        statusOptions={subTab === 'schedules' ? schedStatuses : subTab === 'marks' ? examStatuses : []}
        statusValue={statusFilter}
        onStatusChange={(val) => { setStatusFilter(val); setPage(1); }}
        extraFilters={
          <>
            <div style={{ minWidth: 190 }}>
              <SearchableSelect
                options={[{ value: '', label: 'All Exam Types' }, ...EXAM_TYPES]}
                value={examTypeFilter}
                onChange={(val) => { setExamTypeFilter(val); setPage(1); }}
              />
            </div>
            <div style={{ minWidth: 175 }}>
              <SearchableSelect
                options={[
                  { value: '', label: `All ${activeInstitution?.program_label || 'Class'}s` },
                  ...tenantPrograms.map((p) => ({ value: p.id, label: p.name })),
                ]}
                value={programFilter}
                onChange={(val) => { setProgramFilter(val); setPage(1); }}
              />
            </div>
          </>
        }
        actionLabel={
          canEdit
            ? subTab === 'schedules'
              ? 'Schedule Exam'
              : subTab === 'papers'
              ? 'Upload Question Paper'
              : subTab === 'duties'
              ? 'Assign Duty & Seating'
              : subTab === 'malpractice'
              ? 'Report Incident'
              : 'Enter Marks'
            : ''
        }
        onAction={
          canEdit
            ? subTab === 'schedules'
              ? openAddSchedule
              : subTab === 'papers'
              ? openAddQp
              : subTab === 'duties'
              ? openAddDuty
              : subTab === 'malpractice'
              ? openAddMal
              : openAddMark
            : null
        }
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'schedules' ? (
              <tr>
                <th>Exam Type</th>
                <th>Exam</th>
                <th>{activeInstitution?.program_label || 'Class'}</th>
                <th>Subject</th>
                <th>Date</th>
                <th>Time</th>
                <th>Room</th>
                <th>Max / Pass</th>
                <th>Status</th>
                {(canEdit || canDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            ) : subTab === 'papers' ? (
              <tr>
                <th>Exam</th>
                <th>{activeInstitution?.program_label || 'Class'} &amp; Subject</th>
                <th>Paper File</th>
                <th>Instructions</th>
                <th>Uploaded By</th>
                <th>Verification</th>
                {canApproveMarks && <th style={{ textAlign: 'right' }}>Action</th>}
              </tr>
            ) : subTab === 'duties' ? (
              <tr>
                <th>Exam</th>
                <th>Date &amp; Time</th>
                <th>Hall / Room</th>
                <th>Seating Roll Range</th>
                <th>Invigilator</th>
                <th>Status</th>
              </tr>
            ) : subTab === 'malpractice' ? (
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Exam &amp; Hall</th>
                <th>Incident Details</th>
                <th>Action Taken</th>
                <th>Reported By</th>
              </tr>
            ) : (
              <tr>
                <th>Exam Type</th>
                <th>Exam</th>
                <th>{activeInstitution?.program_label || 'Class'}</th>
                <th>Student</th>
                <th>Subject</th>
                <th>Marks</th>
                <th>Grade</th>
                <th>Result</th>
                <th>Approval</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={11} className="erp-empty-cell">No examination records found.</td></tr>
            ) : subTab === 'papers' ? (
              paginatedRows.map((qp) => (
                <tr key={qp.id}>
                  <td><strong>{qp.exam_name}</strong></td>
                  <td>{tenantPrograms.find((p) => p.id === qp.program_id)?.name || '-'} • {tenantSubjects.find((s) => s.id === qp.subject_id)?.name || '-'}</td>
                  <td><code>{qp.file_name || 'Paper.pdf'}</code></td>
                  <td>{qp.instructions}</td>
                  <td>{qp.uploaded_by} <div style={{ fontSize: 11, color: '#64748b' }}>{qp.uploaded_at}</div></td>
                  <td><span className={`erp-status-pill ${qp.format_verified ? 'pill-green' : 'pill-amber'}`}>{qp.format_verified ? 'Verified & Sealed' : 'Pending Verification'}</span></td>
                  {canApproveMarks && (
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => toggleVerifyQp(qp)}>
                        {qp.format_verified ? 'Unseal' : 'Verify Format'}
                      </button>
                    </td>
                  )}
                </tr>
              ))
            ) : subTab === 'duties' ? (
              paginatedRows.map((dt) => (
                <tr key={dt.id}>
                  <td><strong>{dt.exam_name}</strong></td>
                  <td>{dt.exam_date} <div style={{ fontSize: 11, color: '#64748b' }}>{dt.time_slot}</div></td>
                  <td><strong>{dt.room}</strong></td>
                  <td><span className="erp-status-pill pill-blue">{dt.roll_range}</span></td>
                  <td>{dt.invigilator}</td>
                  <td><span className="erp-status-pill pill-green">{dt.status}</span></td>
                </tr>
              ))
            ) : subTab === 'malpractice' ? (
              paginatedRows.map((mal) => {
                const stu = tenantStudents.find((s) => s.id === mal.student_id);
                return (
                  <tr key={mal.id}>
                    <td><strong>{mal.date}</strong></td>
                    <td><strong>{stu?.full_name || mal.student_id}</strong></td>
                    <td>{mal.exam_name} ({mal.room})</td>
                    <td>{mal.description}</td>
                    <td>{mal.action_taken}</td>
                    <td>{mal.reported_by}</td>
                  </tr>
                );
              })
            ) : subTab === 'schedules' ? (
              paginatedRows.map((es) => (
                <tr key={es.id}>
                  <td><span className="erp-status-pill pill-blue">{getExamTypeLabel(resolveExamType(es))}</span></td>
                  <td><strong>{es.exam_name}</strong></td>
                  <td>{tenantPrograms.find((p) => p.id === es.program_id)?.name || '-'}</td>
                  <td>{tenantSubjects.find((s) => s.id === es.subject_id)?.name || '-'}</td>
                  <td>{es.exam_date}</td>
                  <td>{es.time_slot}</td>
                  <td>{es.room}</td>
                  <td>{es.max_marks} / {es.passing_marks}</td>
                  <td><StatusBadge moduleKey="EXAM_SCHEDULE" statusCode={es.status_code} /></td>
                  {(canEdit || canDelete) && (
                    <td>
                      <div className="erp-actions-group">
                        {canEdit && (
                          <button type="button" className="erp-btn-icon btn-edit" title="Edit Schedule" onClick={() => openEditSchedule(es)}>
                            <Edit3 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" className="erp-btn-icon btn-delete" title="Delete Schedule" onClick={() => deleteSchedule(es)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              paginatedRows.map((row) => {
                const stu = tenantStudents.find((s) => s.id === row.student_id);
                const sub = tenantSubjects.find((s) => s.id === row.subject_id);
                const prog = tenantPrograms.find((p) => p.id === (row.program_id || stu?.program_id));
                return (
                  <tr key={row.id}>
                    <td><span className="erp-status-pill pill-blue">{getExamTypeLabel(resolveExamType(row))}</span></td>
                    <td><strong>{row.exam_name}</strong></td>
                    <td>{prog?.name || '-'}</td>
                    <td>{stu?.full_name || row.student_id}</td>
                    <td>{sub?.name || row.subject_id}</td>
                    <td><strong>{row.marks_obtained}</strong> / {row.max_marks} {row.grace_applied && <span style={{ fontSize: 10.5, color: '#7c3aed' }}>(+Grace)</span>}</td>
                    <td><span className="erp-status-pill pill-purple">{row.grade}</span></td>
                    <td><StatusBadge moduleKey="EXAM" statusCode={row.status_code} /></td>
                    <td>
                      {row.approval_status === 'PENDING_APPROVAL' ? (
                        <span className="erp-status-pill pill-amber">Pending Approval</span>
                      ) : (
                        <span className="erp-status-pill pill-green">Approved</span>
                      )}
                    </td>
                    <td>
                      <div className="erp-actions-group">
                        {canApproveMarks && row.approval_status === 'PENDING_APPROVAL' && (
                          <button type="button" className="erp-btn-icon btn-view" title="Approve Marks" onClick={() => approveMark(row)}>
                            <CheckCircle2 size={14} color="#059669" />
                          </button>
                        )}
                        {canEdit && (
                          <button type="button" className="erp-btn-secondary erp-btn-sm" title="Add +5 Grace Marks" onClick={() => applyGraceMarks(row)} style={{ padding: '4px 7px', fontSize: 11 }}>
                            <Sparkles size={12} /> +5 Grace
                          </button>
                        )}
                        <button
                          type="button"
                          className="erp-btn-icon btn-view"
                          title="Open Multi-Exam Report Card"
                          onClick={() => {
                            setReportStudent(stu);
                            setReportExamType('');
                            setViewMode('REPORT');
                          }}
                        >
                          <Eye size={14} />
                        </button>
                        {canEdit && (
                          <button type="button" className="erp-btn-icon btn-edit" title="Edit Marks" onClick={() => openEditMark(row)}>
                            <Edit3 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" className="erp-btn-icon btn-delete" title="Delete Marks" onClick={() => deleteMark(row)}>
                            <Trash2 size={14} />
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
    </div>
  );
}
