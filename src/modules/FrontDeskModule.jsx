import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Download,
  Package,
  PhoneCall,
  Plus,
  Save,
  UserCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { exportToExcel } from '../utils/excel';
import { showError, showSuccess, showToast } from '../utils/swal';

export default function FrontDeskModule({ selectedChildId }) {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    programs,
    divisions,
    students,
    setStudents,
    admissionInquiries,
    setAdmissionInquiries,
    visitors,
    setVisitors,
    pickupRequests,
    setPickupRequests,
    courierLogs,
    setCourierLogs,
    appointments,
    setAppointments,
    callLogs,
    setCallLogs,
    timetable,
    setExpenses,
    hasPermission,
    logActivity,
  } = useApp();

  const [subTab, setSubTab] = useState('inquiries'); // 'inquiries' | 'visitors' | 'pickups' | 'courier' | 'appointments' | 'calls'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'INQ_FORM' | 'VIS_FORM' | 'PKP_FORM' | 'CUR_FORM' | 'APT_FORM' | 'CALL_FORM'
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [inqForm, setInqForm] = useState({});
  const [visForm, setVisForm] = useState({});
  const [pkpForm, setPkpForm] = useState({});
  const [curForm, setCurForm] = useState({});
  const [aptForm, setAptForm] = useState({});
  const [callForm, setCallForm] = useState({});

  const canManage = hasPermission('front_desk', 'create') || hasPermission('front_desk', 'edit');
  const isParentOrStudent = ['STUDENT', 'PARENT'].includes(currentUser?.role);
  const programLabel = activeInstitution?.program_label || 'Class';

  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantDivisions = divisions.filter((d) => d.tenant_id === activeTenantId && d.is_active);
  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);

  const getProgramName = (id) => programs.find((p) => p.id === id)?.name || '-';
  const getStudent = (id) => tenantStudents.find((s) => s.id === id);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    let base = [];
    if (subTab === 'inquiries') base = admissionInquiries.filter((x) => x.tenant_id === activeTenantId);
    else if (subTab === 'visitors') base = visitors.filter((x) => x.tenant_id === activeTenantId);
    else if (subTab === 'pickups') {
      base = pickupRequests
        .filter((x) => x.tenant_id === activeTenantId)
        .filter((x) => {
          if (currentUser?.role === 'STUDENT') return x.student_id === currentUser.student_id;
          if (currentUser?.role === 'PARENT') return x.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
          return true;
        });
    } else if (subTab === 'courier') base = courierLogs.filter((x) => x.tenant_id === activeTenantId);
    else if (subTab === 'calls') base = (callLogs || []).filter((x) => x.tenant_id === activeTenantId);
    else {
      base = appointments
        .filter((x) => x.tenant_id === activeTenantId)
        .filter((x) => {
          if (currentUser?.role === 'STUDENT') return x.student_id === currentUser.student_id;
          if (currentUser?.role === 'PARENT') return x.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
          return true;
        });
    }
    if (!q) return base;
    return base.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  }, [subTab, admissionInquiries, visitors, pickupRequests, courierLogs, appointments, activeTenantId, currentUser, selectedChildId, search]);

  const { rows: paginatedRows, safePage } = paginateItems(filteredData, page, pageSize);

  const convertInquiryToStudent = (inq) => {
    const progId = inq.program_id || tenantPrograms[0]?.id || '';
    const divId = tenantDivisions.find((d) => d.program_id === progId)?.id || '';
    const prefix = activeInstitution?.code?.split('-')[0] || 'STU';
    setStudents((prev) => [
      {
        id: `STU-${Date.now()}`,
        tenant_id: activeTenantId,
        admission_no: `${prefix}-2026-${prev.length + 101}`,
        roll_no: `NEW-${prev.length + 1}`,
        full_name: inq.student_name,
        program_id: progId,
        division_id: divId,
        parent_name: inq.parent_name,
        parent_phone: inq.phone,
        email: inq.email || '',
        gender: 'Male',
        dob: '2012-01-01',
        admission_status: 'CONFIRMED',
        status_code: 'ACTIVE',
      },
      ...prev,
    ]);
    setAdmissionInquiries((prev) => prev.map((x) => (x.id === inq.id ? { ...x, status: 'ADMITTED' } : x)));
    logActivity('Front Desk', 'Converted Inquiry to Admission', `${inq.student_name} admitted.`);
    showSuccess('Converted to Student Admission', `${inq.student_name} is now enrolled in Students directory.`);
  };

  const handlePickupDecision = (pkp, nextStatus) => {
    let remark = nextStatus === 'APPROVED' ? 'Approved by class teacher' : '';
    if (nextStatus === 'REJECTED' && typeof window !== 'undefined') {
      remark = window.prompt('Enter rejection remark for parent:', 'Class test in progress until 2:00 PM') || 'Rejected by class teacher';
    }
    setPickupRequests((prev) =>
      prev.map((x) => (x.id === pkp.id ? { ...x, status: nextStatus, teacher_remark: remark } : x))
    );
    logActivity('Front Desk', `Pickup ${nextStatus}`, `${getStudent(pkp.student_id)?.full_name || pkp.student_id}`);
    showToast(`Pickup request ${nextStatus.toLowerCase()}`, nextStatus === 'APPROVED' ? 'success' : 'warning');
  };

  const resolveCurrentTeacherForStudent = (studentId) => {
    const stu = getStudent(studentId);
    const slot = (timetable || []).find(
      (t) => t.tenant_id === activeTenantId && (!stu?.program_id || t.program_id === stu.program_id)
    );
    return slot?.teacher_name || 'Prof. Rajesh Kulkarni';
  };

  const replyInquiry = (inq) => {
    const reply = typeof window !== 'undefined' ? window.prompt(`Follow-up reply for ${inq.student_name}:`, inq.reply || 'Campus visit scheduled for tomorrow at 11 AM.') : 'Followed up';
    if (!reply) return;
    setAdmissionInquiries((prev) => prev.map((x) => (x.id === inq.id ? { ...x, reply, status: x.status === 'NEW' ? 'FOLLOWED_UP' : x.status } : x)));
    logActivity('Front Desk', 'Inquiry Reply Sent', `${inq.student_name}: ${reply}`);
    showToast('Inquiry follow-up saved & parent notified');
  };

  const handleCreateOpen = () => {
    const today = new Date().toISOString().slice(0, 10);
    if (subTab === 'inquiries') {
      setInqForm({
        student_name: '',
        parent_name: '',
        phone: '',
        email: '',
        program_id: tenantPrograms[0]?.id || '',
        source: currentUser?.role === 'TEACHER' ? 'Teacher Field Visit' : 'Receptionist Desk',
        follow_up_date: today,
        notes: '',
        status: 'NEW',
      });
      setViewMode('INQ_FORM');
    } else if (subTab === 'visitors') {
      setVisForm({ visitor_name: '', phone: '', purpose: '', meeting_with: 'Principal', in_time: '11:00 AM', date: today, status: 'INSIDE' });
      setViewMode('VIS_FORM');
    } else if (subTab === 'pickups') {
      const defStuId = tenantStudents[0]?.id || '';
      setPkpForm({ student_id: defStuId, parent_name: '', active_teacher: resolveCurrentTeacherForStudent(defStuId), reason: '', request_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), status: 'PENDING' });
      setViewMode('PKP_FORM');
    } else if (subTab === 'courier') {
      setCurForm({ direction: 'OUTGOING', courier_company: 'BlueDart Express', tracking_no: '', sender_or_receiver: '', items: '', date: today, amount: 0, delivery_status: 'DISPATCHED', shared_with_accounts: true });
      setViewMode('CUR_FORM');
    } else if (subTab === 'calls') {
      setCallForm({ caller_name: '', phone: '', direction: 'INCOMING', department: 'Admission Desk', summary: '', transferred_to: 'Principal', date: new Date().toLocaleString('en-IN'), status: 'FOLLOW_UP' });
      setViewMode('CALL_FORM');
    } else {
      setAptForm({
        student_id: currentUser?.role === 'STUDENT' ? currentUser.student_id : currentUser?.role === 'PARENT' ? (selectedChildId || currentUser.child_ids?.[0]) : tenantStudents[0]?.id || '',
        parent_name: currentUser?.role === 'PARENT' ? currentUser.name : '',
        meeting_with: 'Prof. Rajesh Kulkarni',
        date: today,
        time_slot: '03:00 PM - 03:20 PM',
        topic: 'Parent-Teacher Meeting (PTM)',
        status: 'SCHEDULED',
      });
      setViewMode('APT_FORM');
    }
  };

  const handleExport = () => {
    exportToExcel({
      fileName: `front_desk_${subTab}`,
      sheetName: subTab,
      columns:
        subTab === 'inquiries'
          ? [
              { header: 'Student Name', key: 'student_name' },
              { header: 'Parent', key: 'parent_name' },
              { header: 'Phone', key: 'phone' },
              { header: programLabel, get: (r) => getProgramName(r.program_id) },
              { header: 'Source', key: 'source' },
              { header: 'Follow Up', key: 'follow_up_date' },
              { header: 'Status', key: 'status' },
            ]
          : subTab === 'visitors'
          ? [
              { header: 'Pass No', key: 'pass_no' },
              { header: 'Visitor', key: 'visitor_name' },
              { header: 'Purpose', key: 'purpose' },
              { header: 'Meeting With', key: 'meeting_with' },
              { header: 'Date', key: 'date' },
              { header: 'Status', key: 'status' },
            ]
          : subTab === 'courier'
          ? [
              { header: 'Direction', key: 'direction' },
              { header: 'Company', key: 'courier_company' },
              { header: 'Tracking No', key: 'tracking_no' },
              { header: 'Party', key: 'sender_or_receiver' },
              { header: 'Amount', key: 'amount' },
              { header: 'Status', key: 'delivery_status' },
            ]
          : [
              { header: 'Date/Time', get: (r) => r.date || r.request_time },
              { header: 'Parent', key: 'parent_name' },
              { header: 'Details', get: (r) => r.reason || r.topic },
              { header: 'Status', key: 'status' },
            ],
      rows: filteredData,
    });
    showSuccess('Front Desk Data Exported');
  };

  if (viewMode === 'INQ_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Log Admission Inquiry</h2>
          </div>
          <button type="submit" form="inq-form" className="erp-btn-primary"><Save size={15} /> Submit Inquiry</button>
        </div>
        <form
          id="inq-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setAdmissionInquiries((prev) => [{ ...inqForm, id: `INQ-${Date.now()}`, tenant_id: activeTenantId, entered_by: currentUser?.name || 'Reception', inquiry_date: new Date().toISOString().slice(0, 10) }, ...prev]);
            logActivity('Front Desk', 'New Admission Inquiry', inqForm.student_name);
            showSuccess('Admission Inquiry Logged', 'Visible to Admin and Principal.');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Prospective Student *</label><input className="erp-form-input" required value={inqForm.student_name || ''} onChange={(e) => setInqForm({ ...inqForm, student_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Parent Name *</label><input className="erp-form-input" required value={inqForm.parent_name || ''} onChange={(e) => setInqForm({ ...inqForm, parent_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Phone *</label><input className="erp-form-input" required value={inqForm.phone || ''} onChange={(e) => setInqForm({ ...inqForm, phone: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Email</label><input className="erp-form-input" value={inqForm.email || ''} onChange={(e) => setInqForm({ ...inqForm, email: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Target {programLabel}</label><SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={inqForm.program_id || ''} onChange={(val) => setInqForm({ ...inqForm, program_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Source</label><SearchableSelect options={[{ value: 'Receptionist Desk', label: 'Receptionist Desk' }, { value: 'Teacher Field Visit', label: 'Teacher Field Visit' }, { value: 'Website Form', label: 'Website Form' }]} value={inqForm.source || ''} onChange={(val) => setInqForm({ ...inqForm, source: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Follow-Up Date</label><input type="date" className="erp-form-input" value={inqForm.follow_up_date || ''} onChange={(e) => setInqForm({ ...inqForm, follow_up_date: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Notes</label><textarea rows={3} className="erp-form-textarea" value={inqForm.notes || ''} onChange={(e) => setInqForm({ ...inqForm, notes: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'VIS_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Issue Visitor Gate Pass</h2>
          </div>
          <button type="submit" form="vis-form" className="erp-btn-primary"><Save size={15} /> Issue Pass</button>
        </div>
        <form
          id="vis-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setVisitors((prev) => [{ ...visForm, id: `VIS-${Date.now()}`, tenant_id: activeTenantId, pass_no: `GP-${Date.now().toString().slice(-4)}`, out_time: '' }, ...prev]);
            showSuccess('Visitor Pass Issued');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Visitor Name *</label><input className="erp-form-input" required value={visForm.visitor_name || ''} onChange={(e) => setVisForm({ ...visForm, visitor_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Phone *</label><input className="erp-form-input" required value={visForm.phone || ''} onChange={(e) => setVisForm({ ...visForm, phone: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Meeting With *</label><input className="erp-form-input" required value={visForm.meeting_with || ''} onChange={(e) => setVisForm({ ...visForm, meeting_with: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Purpose *</label><input className="erp-form-input" required value={visForm.purpose || ''} onChange={(e) => setVisForm({ ...visForm, purpose: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Check-In Time</label><input className="erp-form-input" value={visForm.in_time || ''} onChange={(e) => setVisForm({ ...visForm, in_time: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'PKP_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Create Student Early Pickup Request</h2>
          </div>
          <button type="submit" form="pkp-form" className="erp-btn-primary"><Save size={15} /> Notify Teacher</button>
        </div>
        <form
          id="pkp-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            const stu = getStudent(pkpForm.student_id);
            if (!stu) { showError('Select a student'); return; }
            setPickupRequests((prev) => [
              { ...pkpForm, id: `PKP-${Date.now()}`, tenant_id: activeTenantId, parent_name: pkpForm.parent_name || stu.parent_name, requested_by: currentUser?.name || 'Reception', teacher_remark: '' },
              ...prev,
            ]);
            showSuccess('Pickup Request Sent', `Notified active teacher (${pkpForm.active_teacher}) and parent.`);
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={pkpForm.student_id || ''} onChange={(val) => setPkpForm({ ...pkpForm, student_id: val, active_teacher: resolveCurrentTeacherForStudent(val) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Active Period Teacher (Auto-Detected from Timetable) *</label><input className="erp-form-input" required value={pkpForm.active_teacher || ''} onChange={(e) => setPkpForm({ ...pkpForm, active_teacher: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Parent Arrived</label><input className="erp-form-input" value={pkpForm.parent_name || ''} onChange={(e) => setPkpForm({ ...pkpForm, parent_name: e.target.value })} placeholder="Auto-fills student parent if blank" /></div>
          <div className="erp-form-group"><label className="erp-form-label">Reason *</label><input className="erp-form-input" required value={pkpForm.reason || ''} onChange={(e) => setPkpForm({ ...pkpForm, reason: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'CUR_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Log Courier Entry</h2>
          </div>
          <button type="submit" form="cur-form" className="erp-btn-primary"><Save size={15} /> Save Courier</button>
        </div>
        <form
          id="cur-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setCourierLogs((prev) => [{ ...curForm, id: `CUR-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
            if (curForm.shared_with_accounts && Number(curForm.amount) > 0) {
              setExpenses((prev) => [
                { id: `EXP-${Date.now()}`, tenant_id: activeTenantId, voucher_no: `VCH-${Date.now().toString().slice(-4)}`, title: `Courier: ${curForm.courier_company} (${curForm.tracking_no})`, category: 'Postal & Courier', vendor: curForm.courier_company, amount: Number(curForm.amount), date: curForm.date, submitted_by: currentUser?.name || 'Reception', reimbursement: false, bill_ref: curForm.tracking_no, status: 'APPROVED' },
                ...prev,
              ]);
            }
            showSuccess('Courier Record Saved', curForm.shared_with_accounts && Number(curForm.amount) > 0 ? 'Synced courier charge to Accounts Expense ledger.' : '');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Direction</label><SearchableSelect options={[{ value: 'OUTGOING', label: 'Outgoing Dispatch' }, { value: 'INCOMING', label: 'Incoming Received' }]} value={curForm.direction || 'OUTGOING'} onChange={(val) => setCurForm({ ...curForm, direction: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Courier Company *</label><input className="erp-form-input" required value={curForm.courier_company || ''} onChange={(e) => setCurForm({ ...curForm, courier_company: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Tracking Number *</label><input className="erp-form-input" required value={curForm.tracking_no || ''} onChange={(e) => setCurForm({ ...curForm, tracking_no: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Sender or Receiver *</label><input className="erp-form-input" required value={curForm.sender_or_receiver || ''} onChange={(e) => setCurForm({ ...curForm, sender_or_receiver: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Items / Parcel *</label><input className="erp-form-input" required value={curForm.items || ''} onChange={(e) => setCurForm({ ...curForm, items: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Payment Amount (₹)</label><input type="number" min={0} className="erp-form-input" value={curForm.amount || 0} onChange={(e) => setCurForm({ ...curForm, amount: Number(e.target.value) })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'APT_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Schedule PTM Appointment</h2>
          </div>
          <button type="submit" form="apt-form" className="erp-btn-primary"><Save size={15} /> Book Meeting</button>
        </div>
        <form
          id="apt-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            const stu = getStudent(aptForm.student_id);
            setAppointments((prev) => [
              { ...aptForm, id: `APT-${Date.now()}`, tenant_id: activeTenantId, parent_name: aptForm.parent_name || stu?.parent_name || currentUser?.name },
              ...prev,
            ]);
            showSuccess('PTM Appointment Scheduled');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={aptForm.student_id || ''} onChange={(val) => setAptForm({ ...aptForm, student_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Meeting With *</label><input className="erp-form-input" required value={aptForm.meeting_with || ''} onChange={(e) => setAptForm({ ...aptForm, meeting_with: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Date *</label><input type="date" className="erp-form-input" required value={aptForm.date || ''} onChange={(e) => setAptForm({ ...aptForm, date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Time Slot *</label><input className="erp-form-input" required value={aptForm.time_slot || ''} onChange={(e) => setAptForm({ ...aptForm, time_slot: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Topic *</label><input className="erp-form-input" required value={aptForm.topic || ''} onChange={(e) => setAptForm({ ...aptForm, topic: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'CALL_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Log Reception Call &amp; Department Transfer</h2>
          </div>
          <button type="submit" form="call-form" className="erp-btn-primary"><Save size={15} /> Save Call Log</button>
        </div>
        <form
          id="call-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setCallLogs((prev) => [{ ...callForm, id: `CALL-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
            logActivity('Front Desk', 'Call Logged', `${callForm.caller_name} -> ${callForm.transferred_to}`);
            showSuccess('Call Log Recorded');
            setSubTab('calls');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Direction</label><SearchableSelect options={[{ value: 'INCOMING', label: 'Incoming Call' }, { value: 'OUTGOING', label: 'Outgoing Call' }]} value={callForm.direction || 'INCOMING'} onChange={(val) => setCallForm({ ...callForm, direction: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Caller Name *</label><input className="erp-form-input" required value={callForm.caller_name || ''} onChange={(e) => setCallForm({ ...callForm, caller_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Phone Number *</label><input className="erp-form-input" required value={callForm.phone || ''} onChange={(e) => setCallForm({ ...callForm, phone: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Department</label><input className="erp-form-input" value={callForm.department || ''} onChange={(e) => setCallForm({ ...callForm, department: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Transferred To</label><input className="erp-form-input" value={callForm.transferred_to || ''} onChange={(e) => setCallForm({ ...callForm, transferred_to: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Query Summary *</label><textarea rows={3} className="erp-form-textarea" required value={callForm.summary || ''} onChange={(e) => setCallForm({ ...callForm, summary: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ClipboardList size={18} color="#0284c7" />
          Front Desk, Inquiries, Visitors &amp; Reception
        </h2>
        <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={handleExport}>
          <Download size={14} /> Export Excel
        </button>
      </div>

      <div className="erp-tabs">
        {!isParentOrStudent && (
          <button type="button" className={`erp-tab-btn ${subTab === 'inquiries' ? 'active' : ''}`} onClick={() => { setSubTab('inquiries'); setPage(1); }}>
            Admission Inquiries ({admissionInquiries.filter((x) => x.tenant_id === activeTenantId).length})
          </button>
        )}
        {!isParentOrStudent && (
          <button type="button" className={`erp-tab-btn ${subTab === 'visitors' ? 'active' : ''}`} onClick={() => { setSubTab('visitors'); setPage(1); }}>
            Visitor Book ({visitors.filter((x) => x.tenant_id === activeTenantId).length})
          </button>
        )}
        <button type="button" className={`erp-tab-btn ${subTab === 'pickups' ? 'active' : ''}`} onClick={() => { setSubTab('pickups'); setPage(1); }}>
          Pickup Requests ({pickupRequests.filter((x) => x.tenant_id === activeTenantId).length})
        </button>
        {!isParentOrStudent && (
          <button type="button" className={`erp-tab-btn ${subTab === 'courier' ? 'active' : ''}`} onClick={() => { setSubTab('courier'); setPage(1); }}>
            Courier Log ({courierLogs.filter((x) => x.tenant_id === activeTenantId).length})
          </button>
        )}
        {!isParentOrStudent && (
          <button type="button" className={`erp-tab-btn ${subTab === 'calls' ? 'active' : ''}`} onClick={() => { setSubTab('calls'); setPage(1); }}>
            <PhoneCall size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Call Logs ({(callLogs || []).filter((x) => x.tenant_id === activeTenantId).length})
          </button>
        )}
        <button type="button" className={`erp-tab-btn ${subTab === 'appointments' ? 'active' : ''}`} onClick={() => { setSubTab('appointments'); setPage(1); }}>
          PTM Appointments ({appointments.filter((x) => x.tenant_id === activeTenantId).length})
        </button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search records..."
        actionLabel={
          canManage
            ? subTab === 'inquiries'
              ? 'New Inquiry'
              : subTab === 'visitors'
              ? 'Add Visitor'
              : subTab === 'pickups'
              ? 'New Pickup Request'
              : subTab === 'courier'
              ? 'Add Courier'
              : subTab === 'calls'
              ? 'Log Call'
              : 'Book PTM'
            : subTab === 'appointments'
            ? 'Book PTM'
            : ''
        }
        onAction={canManage || subTab === 'appointments' ? handleCreateOpen : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'inquiries' ? (
              <tr><th>Student</th><th>Parent &amp; Phone</th><th>{programLabel}</th><th>Source</th><th>Follow Up &amp; Reply</th><th>Status</th>{canManage && <th style={{ textAlign: 'right' }}>Actions</th>}</tr>
            ) : subTab === 'visitors' ? (
              <tr><th>Pass No</th><th>Visitor</th><th>Meeting With</th><th>Purpose</th><th>Time</th><th>Status</th>{canManage && <th style={{ textAlign: 'right' }}>Action</th>}</tr>
            ) : subTab === 'pickups' ? (
              <tr><th>Student</th><th>Parent &amp; Reason</th><th>Active Teacher</th><th>Teacher Remark</th><th>Status</th>{canManage && <th style={{ textAlign: 'right' }}>Approve</th>}</tr>
            ) : subTab === 'courier' ? (
              <tr><th>Direction</th><th>Company &amp; Tracking</th><th>Party</th><th>Items</th><th>Amount</th><th>Status</th></tr>
            ) : subTab === 'calls' ? (
              <tr><th>Direction</th><th>Caller</th><th>Department &amp; Transfer</th><th>Summary</th><th>Time</th><th>Status</th></tr>
            ) : (
              <tr><th>Student &amp; Parent</th><th>Meeting With</th><th>Date &amp; Time</th><th>Topic</th><th>Status</th></tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={7} className="erp-empty-cell">No records found.</td></tr>
            ) : subTab === 'inquiries' ? (
              paginatedRows.map((inq) => (
                <tr key={inq.id}>
                  <td><strong>{inq.student_name}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>By: {inq.entered_by}</div></td>
                  <td><div>{inq.parent_name}</div><div style={{ fontSize: 12, color: '#059669' }}>{inq.phone}</div></td>
                  <td>{getProgramName(inq.program_id)}</td>
                  <td><span className="erp-status-pill pill-blue">{inq.source}</span></td>
                  <td>
                    <div>{inq.follow_up_date}</div>
                    {inq.reply && <div style={{ fontSize: 11, color: '#0284c7' }}>Reply: {inq.reply}</div>}
                  </td>
                  <td><span className={`erp-status-pill ${inq.status === 'ADMITTED' ? 'pill-green' : inq.status === 'FOLLOWED_UP' ? 'pill-blue' : 'pill-amber'}`}>{inq.status}</span></td>
                  {canManage && (
                    <td>
                      <div className="erp-actions-group">
                        <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => replyInquiry(inq)}>
                          Reply
                        </button>
                        {inq.status !== 'ADMITTED' && (
                          <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => convertInquiryToStudent(inq)}>
                            <UserPlus size={13} /> Convert Admission
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : subTab === 'calls' ? (
              paginatedRows.map((cl) => (
                <tr key={cl.id}>
                  <td><span className="erp-status-pill pill-blue">{cl.direction}</span></td>
                  <td><strong>{cl.caller_name}</strong><div style={{ fontSize: 11.5, color: '#059669' }}>{cl.phone}</div></td>
                  <td>{cl.department} <div style={{ fontSize: 11, color: '#64748b' }}>To: {cl.transferred_to}</div></td>
                  <td>{cl.summary}</td>
                  <td>{cl.date}</td>
                  <td><span className={`erp-status-pill ${cl.status === 'CLOSED' ? 'pill-green' : 'pill-amber'}`}>{cl.status}</span></td>
                </tr>
              ))
            ) : subTab === 'visitors' ? (
              paginatedRows.map((v) => (
                <tr key={v.id}>
                  <td><code style={{ color: '#0284c7', fontWeight: 700 }}>{v.pass_no}</code></td>
                  <td><strong>{v.visitor_name}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>{v.phone}</div></td>
                  <td>{v.meeting_with}</td>
                  <td>{v.purpose}</td>
                  <td>{v.date} • In: {v.in_time}{v.out_time ? ` • Out: ${v.out_time}` : ''}</td>
                  <td><span className={`erp-status-pill ${v.status === 'INSIDE' ? 'pill-amber' : 'pill-green'}`}>{v.status}</span></td>
                  {canManage && (
                    <td style={{ textAlign: 'right' }}>
                      {v.status === 'INSIDE' && (
                        <button
                          type="button"
                          className="erp-btn-secondary erp-btn-sm"
                          onClick={() => {
                            setVisitors((prev) => prev.map((x) => (x.id === v.id ? { ...x, status: 'CHECKED_OUT', out_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) } : x)));
                            showToast('Visitor checked out');
                          }}
                        >
                          <UserCheck size={13} /> Check Out
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            ) : subTab === 'pickups' ? (
              paginatedRows.map((p) => (
                <tr key={p.id}>
                  <td><strong>{getStudent(p.student_id)?.full_name || p.student_id}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>{p.request_time}</div></td>
                  <td><div>{p.parent_name}</div><div style={{ fontSize: 12, color: '#475569' }}>{p.reason}</div></td>
                  <td>{p.active_teacher}</td>
                  <td>{p.teacher_remark || '-'}</td>
                  <td><span className={`erp-status-pill ${p.status === 'APPROVED' ? 'pill-green' : p.status === 'REJECTED' ? 'pill-red' : 'pill-amber'}`}>{p.status}</span></td>
                  {canManage && (
                    <td>
                      <div className="erp-actions-group">
                        <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => handlePickupDecision(p, 'APPROVED')}><CheckCircle2 size={13} /> Allow</button>
                        <button type="button" className="erp-btn-danger erp-btn-sm" onClick={() => handlePickupDecision(p, 'REJECTED')}><XCircle size={13} /> Reject</button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : subTab === 'courier' ? (
              paginatedRows.map((c) => (
                <tr key={c.id}>
                  <td><span className={`erp-status-pill ${c.direction === 'OUTGOING' ? 'pill-blue' : 'pill-teal'}`}>{c.direction}</span></td>
                  <td><strong>{c.courier_company}</strong><div style={{ fontSize: 11.5, color: '#0284c7' }}>{c.tracking_no}</div></td>
                  <td>{c.sender_or_receiver}</td>
                  <td>{c.items}</td>
                  <td><strong>₹{Number(c.amount || 0).toLocaleString('en-IN')}</strong></td>
                  <td><span className="erp-status-pill pill-green">{c.delivery_status}</span></td>
                </tr>
              ))
            ) : (
              paginatedRows.map((a) => (
                <tr key={a.id}>
                  <td><strong>{getStudent(a.student_id)?.full_name || a.student_id}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>Parent: {a.parent_name}</div></td>
                  <td>{a.meeting_with}</td>
                  <td><strong>{a.date}</strong> • {a.time_slot}</td>
                  <td>{a.topic}</td>
                  <td><span className="erp-status-pill pill-blue">{a.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={safePage} totalItems={filteredData.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
