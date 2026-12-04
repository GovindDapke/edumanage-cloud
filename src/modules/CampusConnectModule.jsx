import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  MessageSquare,
  Plus,
  Save,
  Send,
  ShieldAlert,
  Star,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { showSuccess, showToast } from '../utils/swal';

export default function CampusConnectModule() {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    programs,
    subjects,
    students,
    users,
    complaints,
    setComplaints,
    disciplineRecords,
    setDisciplineRecords,
    teacherRatings,
    setTeacherRatings,
    chatGroups,
    setChatGroups,
    chatMessages,
    setChatMessages,
    extraClasses,
    setExtraClasses,
    syllabusBooks,
    setSyllabusBooks,
    hasPermission,
    logActivity,
  } = useApp();

  const [subTab, setSubTab] = useState('chat'); // 'chat' | 'complaints' | 'discipline' | 'ratings' | 'learning'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'GROUP_FORM' | 'CMP_FORM' | 'DSC_FORM' | 'RATE_FORM' | 'EC_FORM' | 'SYL_FORM'
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [msgText, setMsgText] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [liveClassActive, setLiveClassActive] = useState(true);
  const [liveCamera, setLiveCamera] = useState('CAM_1_BOARD');
  const [liveProgramId, setLiveProgramId] = useState('');
  const [bookPageMap, setBookPageMap] = useState({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [groupForm, setGroupForm] = useState({ name: '', members_summary: 'All Parents & Teachers' });
  const [cmpForm, setCmpForm] = useState({ target: 'Principal', subject: '', description: '' });
  const [dscForm, setDscForm] = useState({ student_id: '', incident_type: 'WARNING', title: '', remarks: '' });
  const [rateForm, setRateForm] = useState({ teacher_id: '', stars: 5, comment: '' });
  const [ecForm, setEcForm] = useState({ program_id: '', subject_id: '', topic: '', date: '2026-12-09', start_time: '04:00 PM', end_time: '05:00 PM', room: 'Room 204' });
  const [sylForm, setSylForm] = useState({ program_id: '', subject_id: '', title: '', total_pages: 120, file_name: 'Syllabus_Book.pdf' });

  const isAdminOrPrincipal = ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'PRINCIPAL'].includes(currentUser?.role);
  const isTeacher = currentUser?.role === 'TEACHER';
  const canCreateGroup = isAdminOrPrincipal || isTeacher;
  const canManageDiscipline = isAdminOrPrincipal || isTeacher;
  const isStudentOrParent = ['STUDENT', 'PARENT'].includes(currentUser?.role);

  const tenantGroups = chatGroups.filter((g) => g.tenant_id === activeTenantId);
  const activeGroupId = selectedGroupId || tenantGroups[0]?.id || '';
  const activeGroup = tenantGroups.find((g) => g.id === activeGroupId);
  const activeMessages = chatMessages.filter((m) => m.tenant_id === activeTenantId && m.group_id === activeGroupId);

  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantTeachers = users.filter((u) => u.tenant_id === activeTenantId && u.role === 'TEACHER' && u.is_active);
  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantSubjects = subjects.filter((s) => s.tenant_id === activeTenantId && s.is_active);

  const tenantComplaints = complaints.filter((c) => c.tenant_id === activeTenantId);
  const tenantDiscipline = disciplineRecords.filter((d) => d.tenant_id === activeTenantId);
  const tenantRatings = teacherRatings.filter((r) => r.tenant_id === activeTenantId);
  const tenantExtraClasses = extraClasses.filter((e) => e.tenant_id === activeTenantId);
  const tenantBooks = syllabusBooks.filter((b) => b.tenant_id === activeTenantId);

  const teacherSummaries = useMemo(() => {
    return tenantTeachers.map((t) => {
      const rows = tenantRatings.filter((r) => r.teacher_id === t.id);
      const avg = rows.length > 0 ? (rows.reduce((sum, r) => sum + Number(r.stars || 0), 0) / rows.length).toFixed(1) : 'N/A';
      return { teacher: t, count: rows.length, avg, rows };
    });
  }, [tenantTeachers, tenantRatings]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!msgText.trim() || !activeGroupId) return;
    setChatMessages((prev) => [
      ...prev,
      {
        id: `MSG-${Date.now()}`,
        tenant_id: activeTenantId,
        group_id: activeGroupId,
        sender_name: currentUser?.name || 'Member',
        sender_role: currentUser?.role || 'USER',
        text: msgText.trim(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setMsgText('');
  };

  if (viewMode === 'GROUP_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Create Chat Group</h2>
          </div>
          <button type="submit" form="grp-form" className="erp-btn-primary"><Save size={15} /> Create Group</button>
        </div>
        <form
          id="grp-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            const newId = `GRP-${Date.now()}`;
            setChatGroups((prev) => [{ ...groupForm, id: newId, tenant_id: activeTenantId, created_by: currentUser?.name, channel_type: 'GROUP' }, ...prev]);
            setSelectedGroupId(newId);
            showSuccess('Chat Group Created');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Group Name *</label><input className="erp-form-input" required value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} placeholder="e.g. Class 10 Science Batch" /></div>
          <div className="erp-form-group"><label className="erp-form-label">Audience Selection *</label><SearchableSelect options={[{ value: 'All Members', label: 'All Members (School Wide)' }, { value: 'All Class Parents & Students', label: 'Class Parents & Students' }, { value: 'All Teaching Staff', label: 'All Faculty & Principal' }]} value={groupForm.members_summary} onChange={(val) => setGroupForm({ ...groupForm, members_summary: val })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'CMP_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Submit Direct Complaint</h2>
          </div>
          <button type="submit" form="cmp-form" className="erp-btn-primary"><Save size={15} /> Submit</button>
        </div>
        <form
          id="cmp-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setComplaints((prev) => [{ ...cmpForm, id: `CMP-${Date.now()}`, tenant_id: activeTenantId, submitted_by: currentUser?.name, role: currentUser?.role, date: new Date().toISOString().slice(0, 10), reply: '', status: 'OPEN' }, ...prev]);
            showSuccess('Complaint Submitted', 'Escalated directly to Admin & Principal.');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Escalate To</label><SearchableSelect options={[{ value: 'Principal', label: 'Principal' }, { value: 'Admin', label: 'School Admin' }, { value: 'Transport Desk', label: 'Transport Desk' }]} value={cmpForm.target} onChange={(val) => setCmpForm({ ...cmpForm, target: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Subject *</label><input className="erp-form-input" required value={cmpForm.subject} onChange={(e) => setCmpForm({ ...cmpForm, subject: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Complaint Details *</label><textarea rows={4} className="erp-form-textarea" required value={cmpForm.description} onChange={(e) => setCmpForm({ ...cmpForm, description: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'DSC_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Record Discipline Notice</h2>
          </div>
          <button type="submit" form="dsc-form" className="erp-btn-primary"><Save size={15} /> Save Record</button>
        </div>
        <form
          id="dsc-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setDisciplineRecords((prev) => [{ ...dscForm, id: `DSC-${Date.now()}`, tenant_id: activeTenantId, date: new Date().toISOString().slice(0, 10), recorded_by: currentUser?.name, status: 'ACTIVE' }, ...prev]);
            logActivity('Discipline', dscForm.incident_type, dscForm.title);
            showSuccess('Discipline Record Saved');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={dscForm.student_id || tenantStudents[0]?.id || ''} onChange={(val) => setDscForm({ ...dscForm, student_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Type *</label><SearchableSelect options={[{ value: 'WARNING', label: 'Warning' }, { value: 'COUNSELING', label: 'Counseling' }, { value: 'SUSPENSION', label: 'Suspension' }]} value={dscForm.incident_type} onChange={(val) => setDscForm({ ...dscForm, incident_type: val })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Incident Title *</label><input className="erp-form-input" required value={dscForm.title} onChange={(e) => setDscForm({ ...dscForm, title: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Counseling Remarks *</label><textarea rows={3} className="erp-form-textarea" required value={dscForm.remarks} onChange={(e) => setDscForm({ ...dscForm, remarks: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'RATE_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Rate Teacher (1 to 5 Stars)</h2>
          </div>
          <button type="submit" form="rate-form" className="erp-btn-primary"><Save size={15} /> Submit Rating</button>
        </div>
        <form
          id="rate-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setTeacherRatings((prev) => [
              { ...rateForm, teacher_id: rateForm.teacher_id || tenantTeachers[0]?.id, id: `RTG-${Date.now()}`, tenant_id: activeTenantId, rater_id: currentUser?.id, rater_name: `${currentUser?.name} (${currentUser?.role})`, date: new Date().toISOString().slice(0, 10) },
              ...prev,
            ]);
            showSuccess('Rating Submitted', 'Your individual identity is hidden from teachers and visible only to Admin.');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Teacher *</label><SearchableSelect options={tenantTeachers.map((t) => ({ value: t.id, label: t.name, sublabel: t.designation }))} value={rateForm.teacher_id || tenantTeachers[0]?.id || ''} onChange={(val) => setRateForm({ ...rateForm, teacher_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Star Rating *</label><SearchableSelect options={[5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${'★'.repeat(n)} (${n} of 5)` }))} value={rateForm.stars} onChange={(val) => setRateForm({ ...rateForm, stars: Number(val) })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Feedback Comment *</label><textarea rows={3} className="erp-form-textarea" required value={rateForm.comment} onChange={(e) => setRateForm({ ...rateForm, comment: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'EC_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Schedule Extra Class</h2>
          </div>
          <button type="submit" form="ec-form" className="erp-btn-primary"><Save size={15} /> Schedule &amp; Notify</button>
        </div>
        <form
          id="ec-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setExtraClasses((prev) => [{ ...ecForm, program_id: ecForm.program_id || tenantPrograms[0]?.id, subject_id: ecForm.subject_id || tenantSubjects[0]?.id, id: `EC-${Date.now()}`, tenant_id: activeTenantId, teacher_name: currentUser?.name || 'Faculty' }, ...prev]);
            showSuccess('Extra Class Scheduled', 'Parents and students notified with date & timings.');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">{activeInstitution?.program_label || 'Class'}</label><SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={ecForm.program_id || tenantPrograms[0]?.id || ''} onChange={(val) => setEcForm({ ...ecForm, program_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Subject</label><SearchableSelect options={tenantSubjects.map((s) => ({ value: s.id, label: s.name }))} value={ecForm.subject_id || tenantSubjects[0]?.id || ''} onChange={(val) => setEcForm({ ...ecForm, subject_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Topic *</label><input className="erp-form-input" required value={ecForm.topic} onChange={(e) => setEcForm({ ...ecForm, topic: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Date *</label><input type="date" className="erp-form-input" required value={ecForm.date} onChange={(e) => setEcForm({ ...ecForm, date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Start Time *</label><input className="erp-form-input" required value={ecForm.start_time} onChange={(e) => setEcForm({ ...ecForm, start_time: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">End Time *</label><input className="erp-form-input" required value={ecForm.end_time} onChange={(e) => setEcForm({ ...ecForm, end_time: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <MessageSquare size={18} color="#0284c7" />
          Campus Chat, Complaints, Discipline &amp; Digital Learning
        </h2>
      </div>

      <div className="erp-tabs">
        <button type="button" className={`erp-tab-btn ${subTab === 'chat' ? 'active' : ''}`} onClick={() => setSubTab('chat')}>Chat Groups ({tenantGroups.length})</button>
        <button type="button" className={`erp-tab-btn ${subTab === 'complaints' ? 'active' : ''}`} onClick={() => setSubTab('complaints')}>Complaints ({tenantComplaints.length})</button>
        <button type="button" className={`erp-tab-btn ${subTab === 'discipline' ? 'active' : ''}`} onClick={() => setSubTab('discipline')}>Discipline ({tenantDiscipline.length})</button>
        <button type="button" className={`erp-tab-btn ${subTab === 'ratings' ? 'active' : ''}`} onClick={() => setSubTab('ratings')}>Teacher Ratings ({tenantRatings.length})</button>
        <button type="button" className={`erp-tab-btn ${subTab === 'learning' ? 'active' : ''}`} onClick={() => setSubTab('learning')}>Syllabus, Extra Class &amp; Live Video</button>
      </div>

      {subTab === 'chat' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 280px) 1fr', gap: 16 }}>
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <strong style={{ fontSize: 13 }}>Channels</strong>
              {canCreateGroup && (
                <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => setViewMode('GROUP_FORM')}>
                  <Plus size={13} /> Group
                </button>
              )}
            </div>
            {tenantGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGroupId(g.id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '9px 10px',
                  borderRadius: 8,
                  border: activeGroupId === g.id ? '1px solid #0284c7' : '1px solid #e2e8f0',
                  background: activeGroupId === g.id ? '#e0f2fe' : '#ffffff',
                  marginBottom: 8,
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{g.name}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{g.members_summary}</div>
              </button>
            ))}
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, display: 'flex', flexDirection: 'column', minHeight: 340 }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', fontWeight: 700, fontSize: 13.5 }}>
              {activeGroup?.name || 'Select a Chat Group'}
            </div>
            <div style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 280, overflowY: 'auto' }}>
              {activeMessages.map((m) => (
                <div key={m.id} style={{ padding: '8px 12px', borderRadius: 10, background: m.sender_name === currentUser?.name ? '#e0f2fe' : '#f1f5f9', alignSelf: m.sender_name === currentUser?.name ? 'flex-end' : 'flex-start', maxWidth: '78%' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#0284c7' }}>{m.sender_name} • {m.time}</div>
                  <div style={{ fontSize: 13, color: '#0f172a', marginTop: 2 }}>{m.text}</div>
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} style={{ display: 'flex', gap: 8, padding: 12, borderTop: '1px solid #e2e8f0' }}>
              <input className="erp-form-input" style={{ flex: 1 }} placeholder="Write a message..." value={msgText} onChange={(e) => setMsgText(e.target.value)} />
              <button type="submit" className="erp-btn-primary"><Send size={14} /> Send</button>
            </form>
          </div>
        </div>
      )}

      {subTab === 'complaints' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
            <button type="button" className="erp-btn-primary" onClick={() => setViewMode('CMP_FORM')}>
              <Plus size={14} /> Submit Complaint
            </button>
          </div>
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr><th>Submitted By</th><th>Escalated To</th><th>Subject &amp; Details</th><th>Admin Reply</th><th>Status</th>{isAdminOrPrincipal && <th style={{ textAlign: 'right' }}>Respond</th>}</tr>
              </thead>
              <tbody>
                {tenantComplaints.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.submitted_by}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>{c.date}</div></td>
                    <td><span className="erp-status-pill pill-blue">{c.target}</span></td>
                    <td><strong>{c.subject}</strong><div style={{ fontSize: 12, color: '#475569' }}>{c.description}</div></td>
                    <td>{c.reply || '-'}</td>
                    <td><span className={`erp-status-pill ${c.status === 'RESOLVED' ? 'pill-green' : 'pill-amber'}`}>{c.status}</span></td>
                    {isAdminOrPrincipal && (
                      <td style={{ textAlign: 'right' }}>
                        {c.status !== 'RESOLVED' && (
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <input
                              className="erp-form-input"
                              style={{ width: 170 }}
                              placeholder="Reply..."
                              value={replyDrafts[c.id] || ''}
                              onChange={(e) => setReplyDrafts((p) => ({ ...p, [c.id]: e.target.value }))}
                            />
                            <button
                              type="button"
                              className="erp-btn-primary erp-btn-sm"
                              onClick={() => {
                                setComplaints((prev) => prev.map((x) => (x.id === c.id ? { ...x, reply: replyDrafts[c.id] || 'Resolved by Principal Desk', status: 'RESOLVED' } : x)));
                                showToast('Complaint resolved');
                              }}
                            >
                              Resolve
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'discipline' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
            {canManageDiscipline && (
              <button type="button" className="erp-btn-primary" onClick={() => setViewMode('DSC_FORM')}>
                <ShieldAlert size={14} /> Add Discipline Record
              </button>
            )}
          </div>
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead><tr><th>Date</th><th>Student</th><th>Type</th><th>Title &amp; Counseling Remarks</th><th>Recorded By</th></tr></thead>
              <tbody>
                {tenantDiscipline.map((d) => {
                  const stu = tenantStudents.find((s) => s.id === d.student_id);
                  return (
                    <tr key={d.id}>
                      <td>{d.date}</td>
                      <td><strong>{stu?.full_name || d.student_id}</strong></td>
                      <td><span className={`erp-status-pill ${d.incident_type === 'SUSPENSION' ? 'pill-red' : 'pill-amber'}`}>{d.incident_type}</span></td>
                      <td><strong>{d.title}</strong><div style={{ fontSize: 12, color: '#475569' }}>{d.remarks}</div></td>
                      <td>{d.recorded_by}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'ratings' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 12.5, color: '#64748b' }}>
              {isTeacher ? 'Privacy Rule: Teachers see only their anonymous average rating. Individual student/parent identities are visible only to Admin.' : 'Admin Privacy Rule: Individual student & parent rater identities are restricted to Admin & Principal.'}
            </div>
            {isStudentOrParent && (
              <button type="button" className="erp-btn-primary" onClick={() => setViewMode('RATE_FORM')}>
                <Star size={14} /> Rate a Teacher
              </button>
            )}
          </div>

          <div className="modern-kpi-grid" style={{ marginBottom: 16 }}>
            {teacherSummaries.map(({ teacher, count, avg }) => (
              <div key={teacher.id} className="modern-kpi-card">
                <div className="kpi-title-text">{teacher.name}</div>
                <div className="kpi-value-text" style={{ color: '#f59e0b' }}>{avg} ★</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>{count} rating(s) received</div>
              </div>
            ))}
          </div>

          {!isTeacher && (
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead><tr><th>Teacher</th><th>Rating</th><th>Feedback Comment</th>{isAdminOrPrincipal && <th>Submitted By (Admin Only)</th>}<th>Date</th></tr></thead>
                <tbody>
                  {tenantRatings.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{tenantTeachers.find((t) => t.id === r.teacher_id)?.name || r.teacher_id}</strong></td>
                      <td><span className="erp-status-pill pill-amber">{r.stars} ★</span></td>
                      <td>{r.comment}</td>
                      {isAdminOrPrincipal && <td><strong>{r.rater_name}</strong></td>}
                      <td>{r.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'learning' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Live Class Monitor + Prayer Audio Demo */}
          <div className="dash-charts-grid">
            <div className="erp-card" style={{ marginBottom: 0 }}>
              <div className="erp-card-header">
                <h3 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Video size={16} color="#0284c7" /> Live Class &amp; Event Stream
                </h3>
                {isAdminOrPrincipal && (
                  <button type="button" className={liveClassActive ? 'erp-btn-danger erp-btn-sm' : 'erp-btn-primary erp-btn-sm'} onClick={() => setLiveClassActive((p) => !p)}>
                    {liveClassActive ? 'Disable Live Button' : 'Enable Live Button'}
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <SearchableSelect
                  options={[{ value: '', label: tenantPrograms[0]?.name || 'Class 10-A' }, ...tenantPrograms.map((p) => ({ value: p.id, label: p.name }))]}
                  value={liveProgramId}
                  onChange={setLiveProgramId}
                />
                <button type="button" className={liveCamera === 'CAM_1_BOARD' ? 'erp-btn-primary erp-btn-sm' : 'erp-btn-secondary erp-btn-sm'} onClick={() => setLiveCamera('CAM_1_BOARD')}>
                  Camera 1: Board View
                </button>
                <button type="button" className={liveCamera === 'CAM_2_STUDENT' ? 'erp-btn-primary erp-btn-sm' : 'erp-btn-secondary erp-btn-sm'} onClick={() => setLiveCamera('CAM_2_STUDENT')}>
                  Camera 2: Student View
                </button>
              </div>
              <div style={{ padding: 18, borderRadius: 10, background: '#0f172a', color: '#e2e8f0', textAlign: 'center' }}>
                <div style={{ fontSize: 12, color: liveClassActive ? '#10b981' : '#ef4444', fontWeight: 700 }}>
                  ● {liveClassActive ? 'LIVE STREAM ACTIVE' : 'LIVE STREAM DISABLED BY ADMIN'}
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, marginTop: 6 }}>
                  {liveCamera === 'CAM_1_BOARD' ? 'Camera 1 — Whiteboard & Lecture Feed' : 'Camera 2 — Classroom Student View'}
                </div>
              </div>
            </div>

            <div className="erp-card" style={{ marginBottom: 0 }}>
              <div className="erp-card-header">
                <h3 className="erp-card-title">Morning Assembly &amp; School Prayer</h3>
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.7, color: '#334155', margin: '0 0 10px' }}>
                “Where the mind is without fear and the head is held high; where knowledge is free — guide our students with wisdom, discipline, and kindness.”
              </p>
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => showToast('Playing Morning School Prayer Audio')}>
                Play School Prayer Audio
              </button>
            </div>
          </div>

          {/* Syllabus E-Books */}
          <div className="erp-card" style={{ marginBottom: 0 }}>
            <div className="erp-card-header">
              <h3 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BookOpen size={16} color="#0284c7" /> Digital Syllabus Books (Page Reader)
              </h3>
            </div>
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead><tr><th>Book Title</th><th>File</th><th>Current Page</th><th>Jump to Page</th></tr></thead>
                <tbody>
                  {tenantBooks.map((b) => {
                    const currPg = bookPageMap[b.id] || 1;
                    return (
                      <tr key={b.id}>
                        <td><strong>{b.title}</strong></td>
                        <td><code style={{ color: '#0284c7' }}>{b.file_name}</code></td>
                        <td><strong>Page {currPg}</strong> of {b.total_pages}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setBookPageMap((p) => ({ ...p, [b.id]: Math.max(1, currPg - 1) }))}>Prev</button>
                            <input type="number" min={1} max={b.total_pages} className="erp-form-input" style={{ width: 76 }} value={currPg} onChange={(e) => setBookPageMap((p) => ({ ...p, [b.id]: Math.min(b.total_pages, Math.max(1, Number(e.target.value))) }))} />
                            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setBookPageMap((p) => ({ ...p, [b.id]: Math.min(b.total_pages, currPg + 1) }))}>Next</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Extra Classes Scheduler */}
          <div className="erp-card" style={{ marginBottom: 0 }}>
            <div className="erp-card-header">
              <h3 className="erp-card-title">Extra Classes Schedule</h3>
              {canManageDiscipline && (
                <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => setViewMode('EC_FORM')}>
                  <Plus size={13} /> Schedule Extra Class
                </button>
              )}
            </div>
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead><tr><th>Topic</th><th>{activeInstitution?.program_label || 'Class'}</th><th>Date</th><th>Timings</th><th>Faculty</th><th>Room</th></tr></thead>
                <tbody>
                  {tenantExtraClasses.map((ec) => (
                    <tr key={ec.id}>
                      <td><strong>{ec.topic}</strong></td>
                      <td>{tenantPrograms.find((p) => p.id === ec.program_id)?.name || '-'}</td>
                      <td>{ec.date}</td>
                      <td>{ec.start_time} - {ec.end_time}</td>
                      <td>{ec.teacher_name}</td>
                      <td>{ec.room}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
