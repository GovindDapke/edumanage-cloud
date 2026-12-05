import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  Download,
  FileSpreadsheet,
  MessageSquare,
  Save,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { downloadExcelTemplate, exportToExcel, parseExcelFile } from '../utils/excel';
import { showError, showSuccess, showToast } from '../utils/swal';

export default function AttendanceModule({ selectedChildId }) {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    students,
    programs,
    divisions,
    attendance,
    setAttendance,
    getStatusOptions,
    hasPermission,
  } = useApp();

  const canMark = hasPermission('attendance', 'create') || hasPermission('attendance', 'edit');
  const fileInputRef = useRef(null);

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'ROLLCALL' | 'IMPORT'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const programLabel = activeInstitution?.program_label || 'Class';
  const divisionLabel = activeInstitution?.division_label || 'Section';

  const attendanceStatuses = getStatusOptions(activeTenantId, 'ATTENDANCE', true);
  const tenantStudents = useMemo(() => students.filter((s) => s.tenant_id === activeTenantId), [students, activeTenantId]);
  const tenantPrograms = useMemo(() => programs.filter((p) => p.tenant_id === activeTenantId && p.is_active), [programs, activeTenantId]);
  const tenantDivisions = useMemo(() => divisions.filter((d) => d.tenant_id === activeTenantId && d.is_active), [divisions, activeTenantId]);

  // Roll-Call state
  const [rcDate, setRcDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rcProgramId, setRcProgramId] = useState('');
  const [rcDivisionId, setRcDivisionId] = useState('');
  const [rcWhatsAppAbsentees, setRcWhatsAppAbsentees] = useState(true);
  const [rcEntries, setRcEntries] = useState({}); // { [studentId]: { status_code, remarks } }

  // Import state
  const [importFileName, setImportFileName] = useState('');
  const [importPreview, setImportPreview] = useState([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const assignedDivs = currentUser?.assigned_division_ids || [];
    return attendance
      .filter((a) => a.tenant_id === activeTenantId)
      .filter((a) => {
        if (currentUser?.role === 'STUDENT') return a.student_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return a.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        if (currentUser?.role === 'TEACHER' && assignedDivs.length > 0) return assignedDivs.includes(a.division_id);
        return true;
      })
      .filter((a) => {
        const stu = tenantStudents.find((s) => s.id === a.student_id);
        const matchQ =
          !q ||
          (stu?.full_name || '').toLowerCase().includes(q) ||
          (stu?.admission_no || '').toLowerCase().includes(q) ||
          (stu?.roll_no || '').toLowerCase().includes(q) ||
          a.date.includes(q) ||
          (a.remarks || '').toLowerCase().includes(q);
        const matchStatus = !statusFilter || a.status_code === statusFilter;
        const matchDate = !dateFilter || a.date === dateFilter;
        const matchProg = !programFilter || a.program_id === programFilter;
        return matchQ && matchStatus && matchDate && matchProg;
      });
  }, [attendance, activeTenantId, currentUser, selectedChildId, tenantStudents, search, statusFilter, dateFilter, programFilter]);

  const { rows: paginatedRows, safePage } = paginateItems(filtered, page, pageSize);

  const getStudent = (id) => tenantStudents.find((s) => s.id === id);
  const getProgramName = (id) => programs.find((p) => p.id === id)?.name || '-';
  const getDivisionName = (id) => divisions.find((d) => d.id === id)?.name || '-';

  const initRollCallSheet = (dateVal, progId, divId) => {
    const list = tenantStudents.filter(
      (s) => (!progId || s.program_id === progId) && (!divId || s.division_id === divId)
    );
    const defaultStatus = attendanceStatuses.find((st) => st.value === 'PRESENT')?.value || attendanceStatuses[0]?.value || 'PRESENT';
    const nextMap = {};
    list.forEach((stu) => {
      const existing = attendance.find(
        (a) => a.tenant_id === activeTenantId && a.student_id === stu.id && a.date === dateVal
      );
      nextMap[stu.id] = {
        status_code: existing?.status_code || defaultStatus,
        remarks: existing?.remarks || '',
      };
    });
    setRcEntries(nextMap);
  };

  const openRollCall = () => {
    const assignedDivs = currentUser?.assigned_division_ids || [];
    const defaultDivObj =
      (currentUser?.role === 'TEACHER' && assignedDivs.length > 0
        ? tenantDivisions.find((d) => assignedDivs.includes(d.id))
        : null) || tenantDivisions[0];
    const progId = defaultDivObj?.program_id || tenantPrograms[0]?.id || '';
    const divId = defaultDivObj?.id || '';
    const today = new Date().toISOString().slice(0, 10);
    setRcDate(today);
    setRcProgramId(progId);
    setRcDivisionId(divId);
    initRollCallSheet(today, progId, divId);
    setViewMode('ROLLCALL');
  };

  const rollCallStudents = useMemo(() => {
    const assignedDivs = currentUser?.assigned_division_ids || [];
    return tenantStudents
      .filter((s) => (!rcProgramId || s.program_id === rcProgramId) && (!rcDivisionId || s.division_id === rcDivisionId))
      .filter((s) => (currentUser?.role === 'TEACHER' && assignedDivs.length > 0 ? assignedDivs.includes(s.division_id) : true));
  }, [tenantStudents, rcProgramId, rcDivisionId, currentUser]);

  const markAllStatus = (code) => {
    setRcEntries((prev) => {
      const next = { ...prev };
      rollCallStudents.forEach((stu) => {
        next[stu.id] = { ...(next[stu.id] || {}), status_code: code };
      });
      return next;
    });
  };

  const handleSaveRollCall = (e) => {
    e.preventDefault();
    const todayStr = new Date().toISOString().slice(0, 10);
    const isAdminOrPrincipal = ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'PRINCIPAL'].includes(currentUser?.role);
    if (!isAdminOrPrincipal && rcDate !== todayStr) {
      showError('Past Date Locked', 'Class Teachers can only mark or edit attendance for today. Past-date modifications require Principal or Admin approval.');
      return;
    }
    if (rollCallStudents.length === 0) {
      showError('No Students', 'No students found in the selected class/section.');
      return;
    }

    const updatedIds = new Set(rollCallStudents.map((s) => s.id));
    const newRecords = rollCallStudents.map((stu, idx) => {
      const entry = rcEntries[stu.id] || { status_code: 'PRESENT', remarks: '' };
      const shouldSendWa = rcWhatsAppAbsentees && entry.status_code !== 'PRESENT';
      return {
        id: `ATT-${Date.now()}-${idx}`,
        tenant_id: activeTenantId,
        date: rcDate,
        student_id: stu.id,
        program_id: stu.program_id,
        division_id: stu.division_id,
        status_code: entry.status_code,
        remarks: entry.remarks || '',
        whatsapp_sent: shouldSendWa,
      };
    });

    setAttendance((prev) => [
      ...newRecords,
      ...prev.filter(
        (a) => !(a.tenant_id === activeTenantId && a.date === rcDate && updatedIds.has(a.student_id))
      ),
    ]);

    const waCount = newRecords.filter((r) => r.whatsapp_sent).length;
    showSuccess(
      'Attendance Saved',
      waCount > 0
        ? `Saved ${newRecords.length} entries & queued ${waCount} WhatsApp parent alert(s).`
        : `Saved ${newRecords.length} attendance entries for ${rcDate}.`
    );
    setViewMode('LIST');
  };

  const quickStatusUpdate = (row, nextCode) => {
    setAttendance((prev) => prev.map((a) => (a.id === row.id ? { ...a, status_code: nextCode } : a)));
    showToast('Attendance updated');
  };

  const handleExportExcel = () => {
    if (filtered.length === 0) {
      showError('No Records', 'No matching attendance entries to export.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    exportToExcel({
      filename: `${activeInstitution?.code || activeTenantId}_Attendance_${today}.xlsx`,
      sheetName: 'Attendance',
      columns: [
        { header: 'Date', key: 'date' },
        { header: 'Admission No', get: (r) => getStudent(r.student_id)?.admission_no || '' },
        { header: 'Roll No', get: (r) => getStudent(r.student_id)?.roll_no || '' },
        { header: 'Student Name', get: (r) => getStudent(r.student_id)?.full_name || r.student_id },
        { header: programLabel, get: (r) => getProgramName(r.program_id) },
        { header: divisionLabel, get: (r) => getDivisionName(r.division_id) },
        { header: 'Status', key: 'status_code' },
        { header: 'WhatsApp Alert', get: (r) => (r.whatsapp_sent ? 'Sent' : 'No') },
        { header: 'Remarks', key: 'remarks' },
      ],
      rows: filtered,
    });
    showSuccess('Excel Exported', `Downloaded ${filtered.length} attendance records.`);
  };

  const handleDownloadTemplate = () => {
    const today = new Date().toISOString().slice(0, 10);
    const sampleRows = tenantStudents.slice(0, 5).map((stu, idx) => ({
      admission_no: stu.admission_no,
      roll_no: stu.roll_no,
      student_name: stu.full_name,
      date: today,
      status_code: idx === 1 ? 'ABSENT' : 'PRESENT',
      remarks: idx === 1 ? 'Informed leave' : '',
      whatsapp_sent: idx === 1 ? 'YES' : 'NO',
    }));
    downloadExcelTemplate({
      filename: `${activeInstitution?.code || activeTenantId}_Attendance_Template.xlsx`,
      sheetName: 'Attendance_Template',
      columns: [
        { header: 'admission_no', key: 'admission_no' },
        { header: 'roll_no', key: 'roll_no' },
        { header: 'student_name', key: 'student_name' },
        { header: 'date', key: 'date' },
        { header: 'status_code', key: 'status_code' },
        { header: 'remarks', key: 'remarks' },
        { header: 'whatsapp_sent', key: 'whatsapp_sent' },
      ],
      sampleRows,
    });
    showSuccess('Template Downloaded', 'Fill statuses (PRESENT, ABSENT, LATE, HALF_DAY) and upload back.');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const { rows } = await parseExcelFile(file);
      if (rows.length === 0) {
        showError('Empty File', 'No rows found inside the uploaded spreadsheet.');
        return;
      }
      const validStatusSet = new Set(attendanceStatuses.map((s) => s.value.toUpperCase()));
      const parsed = rows.map((r) => {
        const adm = (r.admission_no || r.adm_no || '').toLowerCase();
        const roll = (r.roll_no || r.roll || '').toLowerCase();
        const sName = (r.student_name || r.full_name || r.name || '').toLowerCase();
        const stu =
          tenantStudents.find((s) => adm && s.admission_no.toLowerCase() === adm) ||
          tenantStudents.find((s) => roll && s.roll_no.toLowerCase() === roll) ||
          tenantStudents.find((s) => sName && s.full_name.toLowerCase() === sName);

        const dateVal = r.date || new Date().toISOString().slice(0, 10);
        const statusCode = (r.status_code || r.status || 'PRESENT').toUpperCase().replace(/\s+/g, '_');
        const waFlag = ['YES', 'TRUE', '1', 'SENT'].includes((r.whatsapp_sent || r.whatsapp || '').toUpperCase());

        const errors = [];
        if (!stu) errors.push('Student not found');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) errors.push('Date must be YYYY-MM-DD');
        if (validStatusSet.size > 0 && !validStatusSet.has(statusCode)) {
          errors.push(`Unknown status "${statusCode}"`);
        }

        return {
          rowNum: r.__rowNum,
          valid: errors.length === 0,
          errors,
          studentName: stu?.full_name || r.student_name || r.admission_no || '-',
          record: stu
            ? {
                id: `ATT-${Date.now()}-${r.__rowNum}`,
                tenant_id: activeTenantId,
                date: dateVal,
                student_id: stu.id,
                program_id: stu.program_id,
                division_id: stu.division_id,
                status_code: statusCode,
                remarks: r.remarks || '',
                whatsapp_sent: waFlag,
              }
            : null,
        };
      });

      setImportFileName(file.name);
      setImportPreview(parsed);
    } catch (err) {
      showError('Parse Error', err.message || 'Unable to read Excel file.');
    }
  };

  const confirmImportAttendance = () => {
    const validRecords = importPreview.filter((i) => i.valid && i.record).map((i) => i.record);
    if (validRecords.length === 0) {
      showError('Nothing to Import', 'Fix row errors or upload a valid attendance file.');
      return;
    }
    const replaceKeys = new Set(validRecords.map((r) => `${r.student_id}::${r.date}`));
    setAttendance((prev) => [
      ...validRecords,
      ...prev.filter((a) => !(a.tenant_id === activeTenantId && replaceKeys.has(`${a.student_id}::${a.date}`))),
    ]);
    showSuccess('Attendance Imported', `Imported ${validRecords.length} attendance records cleanly.`);
    setImportFileName('');
    setImportPreview([]);
    setViewMode('LIST');
  };

  if (viewMode === 'ROLLCALL') {
    const availableDivs = tenantDivisions.filter((d) => !rcProgramId || d.program_id === rcProgramId);
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Log
            </button>
            <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} color="#0284c7" />
              Class / Section Roll-Call Attendance
            </h2>
          </div>
          <button type="submit" form="rollcall-form" className="erp-btn-primary">
            <Save size={15} /> Save Roll-Call ({rollCallStudents.length})
          </button>
        </div>

        <form id="rollcall-form" onSubmit={handleSaveRollCall}>
          <div className="erp-form-grid" style={{ marginBottom: 16 }}>
            <div className="erp-form-group">
              <label className="erp-form-label">Attendance Date *</label>
              <input
                type="date"
                className="erp-form-input"
                required
                min={!['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'PRINCIPAL'].includes(currentUser?.role) ? new Date().toISOString().slice(0, 10) : undefined}
                max={!['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'PRINCIPAL'].includes(currentUser?.role) ? new Date().toISOString().slice(0, 10) : undefined}
                value={rcDate}
                onChange={(e) => {
                  setRcDate(e.target.value);
                  initRollCallSheet(e.target.value, rcProgramId, rcDivisionId);
                }}
              />
              {!['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'PRINCIPAL'].includes(currentUser?.role) && (
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>Same-day lock active for Class Teachers. Past dates locked to Principal/Admin.</div>
              )}
            </div>
            <div className="erp-form-group">
              <label className="erp-form-label">{programLabel}</label>
              <SearchableSelect
                options={[{ value: '', label: `All ${programLabel}s` }, ...tenantPrograms.map((p) => ({ value: p.id, label: p.name }))]}
                value={rcProgramId}
                onChange={(val) => {
                  const nextDiv = tenantDivisions.find((d) => !val || d.program_id === val)?.id || '';
                  setRcProgramId(val);
                  setRcDivisionId(nextDiv);
                  initRollCallSheet(rcDate, val, nextDiv);
                }}
              />
            </div>
            <div className="erp-form-group">
              <label className="erp-form-label">{divisionLabel}</label>
              <SearchableSelect
                options={[{ value: '', label: `All ${divisionLabel}s` }, ...availableDivs.map((d) => ({ value: d.id, label: d.name }))]}
                value={rcDivisionId}
                onChange={(val) => {
                  setRcDivisionId(val);
                  initRollCallSheet(rcDate, rcProgramId, val);
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => markAllStatus('PRESENT')}>
                Mark All Present
              </button>
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => markAllStatus('ABSENT')}>
                Mark All Absent
              </button>
            </div>
            <label className="erp-switch">
              <input
                type="checkbox"
                checked={rcWhatsAppAbsentees}
                onChange={(e) => setRcWhatsAppAbsentees(e.target.checked)}
              />
              <span style={{ fontSize: 13, fontWeight: 600 }}>Auto-send WhatsApp alerts to Parents for Absentees/Late</span>
            </label>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Admission No</th>
                  <th>Student Name</th>
                  <th>Attendance Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {rollCallStudents.length === 0 ? (
                  <tr><td colSpan={5} className="erp-empty-cell">No students found in selected {programLabel} / {divisionLabel}.</td></tr>
                ) : (
                  rollCallStudents.map((stu) => {
                    const currentEntry = rcEntries[stu.id] || { status_code: 'PRESENT', remarks: '' };
                    return (
                      <tr key={stu.id}>
                        <td><strong>{stu.roll_no}</strong></td>
                        <td><code>{stu.admission_no}</code></td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{stu.full_name}</div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>Parent: {stu.parent_phone}</div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {attendanceStatuses.map((st) => {
                              const active = currentEntry.status_code === st.value;
                              return (
                                <button
                                  key={st.value}
                                  type="button"
                                  className={active ? 'erp-btn-primary erp-btn-sm' : 'erp-btn-secondary erp-btn-sm'}
                                  onClick={() =>
                                    setRcEntries((prev) => ({
                                      ...prev,
                                      [stu.id]: { ...currentEntry, status_code: st.value },
                                    }))
                                  }
                                >
                                  {st.label}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td style={{ minWidth: 180 }}>
                          <input
                            className="erp-form-input"
                            placeholder="Optional remarks..."
                            value={currentEntry.remarks || ''}
                            onChange={(e) =>
                              setRcEntries((prev) => ({
                                ...prev,
                                [stu.id]: { ...currentEntry, remarks: e.target.value },
                              }))
                            }
                          />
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

  if (viewMode === 'IMPORT') {
    const validCount = importPreview.filter((i) => i.valid).length;
    const errorCount = importPreview.length - validCount;

    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Log
            </button>
            <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileSpreadsheet size={18} color="#0284c7" />
              Import Attendance via Excel / CSV
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="erp-btn-secondary" onClick={handleDownloadTemplate}>
              <Download size={15} /> Download Sample Excel
            </button>
            <button type="button" className="erp-btn-primary" onClick={() => fileInputRef.current?.click()}>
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
            {importFileName ? `Loaded: ${importFileName}` : 'Click to Upload .xlsx, .xls, or .csv Attendance Sheet'}
          </div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
            Columns supported: admission_no, roll_no, student_name, date (YYYY-MM-DD), status_code (PRESENT/ABSENT/LATE/HALF_DAY), remarks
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
              <button type="button" className="erp-btn-primary" disabled={validCount === 0} onClick={confirmImportAttendance}>
                <CheckCircle2 size={15} /> Import {validCount} Attendance Rows
              </button>
            </div>

            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Validation</th>
                    <th>Student</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {importPreview.map((item) => (
                    <tr key={item.rowNum}>
                      <td>#{item.rowNum}</td>
                      <td>
                        {item.valid ? (
                          <span className="erp-badge badge-green"><CheckCircle2 size={12} /> Ready</span>
                        ) : (
                          <span className="erp-badge badge-red"><AlertCircle size={12} /> {item.errors.join(', ')}</span>
                        )}
                      </td>
                      <td><strong>{item.studentName}</strong></td>
                      <td>{item.record?.date || '-'}</td>
                      <td>{item.record ? <StatusBadge moduleKey="ATTENDANCE" statusCode={item.record.status_code} /> : '-'}</td>
                      <td>{item.record?.remarks || '-'}</td>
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

  const presentTotal = filtered.filter((a) => a.status_code === 'PRESENT').length;
  const absentTotal = filtered.filter((a) => a.status_code !== 'PRESENT').length;
  const waTotal = filtered.filter((a) => a.whatsapp_sent).length;

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckSquare size={18} color="#0284c7" />
          Daily Attendance &amp; WhatsApp Alerts
        </h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="erp-btn-secondary" onClick={handleExportExcel}>
            <Download size={15} /> Export Excel
          </button>
          {canMark && (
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

      <div className="modern-kpi-grid" style={{ marginBottom: 16 }}>
        <div className="modern-kpi-card"><div className="kpi-title-text">Filtered Records</div><div className="kpi-value-text">{filtered.length}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">Present Logs</div><div className="kpi-value-text" style={{ color: '#059669' }}>{presentTotal}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">Absent &amp; Late</div><div className="kpi-value-text" style={{ color: '#ef4444' }}>{absentTotal}</div></div>
        <div className="modern-kpi-card"><div className="kpi-title-text">WhatsApp Alerts</div><div className="kpi-value-text" style={{ color: '#0284c7' }}>{waTotal}</div></div>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search student, admission no, date, remarks..."
        statusOptions={attendanceStatuses}
        statusValue={statusFilter}
        onStatusChange={(val) => { setStatusFilter(val); setPage(1); }}
        extraFilters={
          <>
            <input
              type="date"
              className="erp-form-input"
              style={{ width: 155, height: 36 }}
              value={dateFilter}
              onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
              title="Filter by Date"
            />
            <div style={{ minWidth: 170 }}>
              <SearchableSelect
                options={[{ value: '', label: `All ${programLabel}s` }, ...tenantPrograms.map((p) => ({ value: p.id, label: p.name }))]}
                value={programFilter}
                onChange={(val) => { setProgramFilter(val); setPage(1); }}
              />
            </div>
          </>
        }
        actionLabel={canMark ? 'Class Roll-Call' : ''}
        onAction={canMark ? openRollCall : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Student</th>
              <th>{programLabel}</th>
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
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>
                        {stu?.admission_no || ''} • Roll: {stu?.roll_no || '-'}
                      </div>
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
    </div>
  );
}
