import React, { useMemo, useState } from 'react';
import { ArrowLeft, Calendar, Download, Edit3, Save, Trash2, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { confirmAction, showSuccess, showToast } from '../utils/swal';

export default function SportsModule({ selectedChildId }) {
  const {
    currentUser,
    activeTenantId,
    students,
    sportsClubs,
    setSportsClubs,
    sportsParticipations,
    setSportsParticipations,
    getStatusOptions,
    hasPermission,
    logActivity,
  } = useApp();

  const [subTab, setSubTab] = useState('participants'); // 'participants' | 'clubs' | 'matches'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'CLUB_FORM' | 'PART_FORM' | 'MATCH_FORM'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [matches, setMatches] = useState([
    {
      id: 'MAT-101',
      title: 'Inter-House Cricket Cup Quarterfinal',
      sport: 'Cricket',
      ground: 'Main Oval Turf',
      match_date: '2026-12-11',
      time_slot: '03:30 PM - 05:30 PM',
      equipment_kit: '2 Match Kits, 6 Balls, Stumps Issued',
      status: 'CONFIRMED',
    },
    {
      id: 'MAT-102',
      title: 'District U-17 Athletics Trials',
      sport: 'Athletics',
      ground: '400m Synthetic Track',
      match_date: '2026-12-16',
      time_slot: '08:30 AM - 12:30 PM',
      equipment_kit: 'Stopwatch Set & Starting Blocks',
      status: 'SCHEDULED',
    },
  ]);

  const [editingClubId, setEditingClubId] = useState(null);
  const [editingPartId, setEditingPartId] = useState(null);
  const [clubForm, setClubForm] = useState({});
  const [partForm, setPartForm] = useState({});
  const [matchForm, setMatchForm] = useState({});

  const canManage = hasPermission('sports', 'create') || hasPermission('sports', 'edit');
  const canDelete = hasPermission('sports', 'delete');
  const sportsStatuses = getStatusOptions(activeTenantId, 'SPORTS', true);
  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantClubs = sportsClubs.filter((c) => c.tenant_id === activeTenantId);

  const filteredClubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenantClubs.filter(
      (c) => !q || c.name.toLowerCase().includes(q) || c.coach_name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    );
  }, [tenantClubs, search]);

  const filteredParticipants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sportsParticipations
      .filter((p) => p.tenant_id === activeTenantId)
      .filter((p) => {
        if (currentUser?.role === 'STUDENT') return p.student_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return p.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        return true;
      })
      .filter((p) => {
        const stuName = tenantStudents.find((s) => s.id === p.student_id)?.full_name || '';
        const sportName = tenantClubs.find((c) => c.id === p.sport_id)?.name || '';
        const matchQ = !q || stuName.toLowerCase().includes(q) || sportName.toLowerCase().includes(q) || p.achievement.toLowerCase().includes(q);
        const matchStatus = !statusFilter || p.status_code === statusFilter;
        return matchQ && matchStatus;
      });
  }, [sportsParticipations, activeTenantId, currentUser, selectedChildId, tenantStudents, tenantClubs, search, statusFilter]);

  const activeList = subTab === 'clubs' ? filteredClubs : subTab === 'matches' ? matches : filteredParticipants;
  const { rows: paginatedRows, safePage } = paginateItems(activeList, page, pageSize);

  const openAddMatch = () => {
    setMatchForm({
      title: '',
      sport: tenantClubs[0]?.name || 'Football',
      ground: 'Main Ground',
      match_date: new Date().toISOString().slice(0, 10),
      time_slot: '04:00 PM - 05:30 PM',
      equipment_kit: 'Standard Match Kit',
      status: 'SCHEDULED',
    });
    setViewMode('MATCH_FORM');
  };

  const saveMatch = (e) => {
    e.preventDefault();
    setMatches((prev) => [{ ...matchForm, id: `MAT-${Date.now()}` }, ...prev]);
    logActivity('Sports', 'Ground & Match Scheduled', `${matchForm.title} (${matchForm.ground})`);
    showSuccess('Match & Ground Slot Booked');
    setViewMode('LIST');
  };

  const openAddClub = () => {
    setEditingClubId(null);
    setClubForm({ name: '', category: 'Outdoor Sport', coach_name: '', schedule: 'Mon, Wed • 4:00 PM', venue: 'Main Ground', max_seats: 25, is_active: true });
    setViewMode('CLUB_FORM');
  };

  const openEditClub = (c) => {
    setEditingClubId(c.id);
    setClubForm({ ...c });
    setViewMode('CLUB_FORM');
  };

  const saveClub = (e) => {
    e.preventDefault();
    if (editingClubId) {
      setSportsClubs((prev) => prev.map((c) => (c.id === editingClubId ? { ...c, ...clubForm } : c)));
      showSuccess('Club Updated');
    } else {
      setSportsClubs((prev) => [{ ...clubForm, id: `SP-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      showSuccess('Club Added');
    }
    setViewMode('LIST');
  };

  const deleteClub = async (c) => {
    const ok = await confirmAction({
      title: `Delete "${c.name}"?`,
      text: 'This club record will be removed.',
      confirmButtonText: 'Yes, Delete',
      confirmButtonColor: '#ef4444',
    });
    if (!ok) return;
    setSportsClubs((prev) => prev.filter((item) => item.id !== c.id));
    showToast('Club deleted', 'warning');
  };

  const openAddParticipant = () => {
    setEditingPartId(null);
    setPartForm({
      sport_id: tenantClubs[0]?.id || '',
      student_id: tenantStudents[0]?.id || '',
      role_position: '',
      achievement: '',
      status_code: sportsStatuses[0]?.value || 'ACTIVE_MEMBER',
    });
    setViewMode('PART_FORM');
  };

  const openEditParticipant = (p) => {
    setEditingPartId(p.id);
    setPartForm({ ...p });
    setViewMode('PART_FORM');
  };

  const saveParticipant = (e) => {
    e.preventDefault();
    if (editingPartId) {
      setSportsParticipations((prev) => prev.map((p) => (p.id === editingPartId ? { ...p, ...partForm } : p)));
      showSuccess('Enrollment Updated');
    } else {
      setSportsParticipations((prev) => [{ ...partForm, id: `SPP-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      showSuccess('Student Enrolled in Club');
    }
    setViewMode('LIST');
  };

  const deleteParticipant = async (p) => {
    const ok = await confirmAction({
      title: 'Remove enrollment?',
      text: 'This student sports enrollment will be removed.',
      confirmButtonText: 'Yes, Remove',
      confirmButtonColor: '#ef4444',
    });
    if (!ok) return;
    setSportsParticipations((prev) => prev.filter((item) => item.id !== p.id));
    showToast('Enrollment removed', 'warning');
  };

  const updateSportStatus = (id, statusCode) => {
    setSportsParticipations((prev) => prev.map((p) => (p.id === id ? { ...p, status_code: statusCode } : p)));
    showToast('Sports status updated');
  };

  const handleExport = () => {
    if (subTab === 'clubs') {
      exportToExcel({
        fileName: 'sports_clubs',
        sheetName: 'Clubs',
        columns: [
          { header: 'Club Name', key: 'name' },
          { header: 'Category', key: 'category' },
          { header: 'Coach', key: 'coach_name' },
          { header: 'Schedule', key: 'schedule' },
          { header: 'Venue', key: 'venue' },
          { header: 'Max Seats', key: 'max_seats' },
        ],
        rows: filteredClubs,
      });
    } else {
      exportToExcel({
        fileName: 'sports_participants',
        sheetName: 'Participation',
        columns: [
          { header: 'Student', get: (r) => tenantStudents.find((s) => s.id === r.student_id)?.full_name || r.student_id },
          { header: 'Club', get: (r) => tenantClubs.find((c) => c.id === r.sport_id)?.name || r.sport_id },
          { header: 'Position', key: 'role_position' },
          { header: 'Achievement', key: 'achievement' },
          { header: 'Status', key: 'status_code' },
        ],
        rows: filteredParticipants,
      });
    }
    showSuccess('Exported to Excel');
  };

  if (viewMode === 'CLUB_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Clubs
            </button>
            <h2 className="erp-card-title">{editingClubId ? 'Edit Club' : 'Add Activity Club'}</h2>
          </div>
          <button type="submit" form="club-form" className="erp-btn-primary">
            <Save size={15} /> {editingClubId ? 'Update Club' : 'Save Club'}
          </button>
        </div>

        <form id="club-form" onSubmit={saveClub} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Club Name *</label><input className="erp-form-input" required value={clubForm.name || ''} onChange={(e) => setClubForm({ ...clubForm, name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Category *</label><SearchableSelect options={[{ value: 'Outdoor Sport', label: 'Outdoor Sport' }, { value: 'Court Sport', label: 'Court Sport' }, { value: 'Indoor STEM', label: 'Indoor STEM' }]} value={clubForm.category || 'Outdoor Sport'} onChange={(val) => setClubForm({ ...clubForm, category: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Coach *</label><input className="erp-form-input" required value={clubForm.coach_name || ''} onChange={(e) => setClubForm({ ...clubForm, coach_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Schedule</label><input className="erp-form-input" value={clubForm.schedule || ''} onChange={(e) => setClubForm({ ...clubForm, schedule: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Venue</label><input className="erp-form-input" value={clubForm.venue || ''} onChange={(e) => setClubForm({ ...clubForm, venue: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Max Seats</label><input type="number" className="erp-form-input" value={clubForm.max_seats || 25} onChange={(e) => setClubForm({ ...clubForm, max_seats: Number(e.target.value) })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'PART_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Participation
            </button>
            <h2 className="erp-card-title">{editingPartId ? 'Edit Enrollment' : 'Enroll Student in Club'}</h2>
          </div>
          <button type="submit" form="part-form" className="erp-btn-primary">
            <Save size={15} /> {editingPartId ? 'Update Enrollment' : 'Enroll Student'}
          </button>
        </div>

        <form id="part-form" onSubmit={saveParticipant} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Club *</label><SearchableSelect options={tenantClubs.map((c) => ({ value: c.id, label: c.name, sublabel: c.category }))} value={partForm.sport_id || ''} onChange={(val) => setPartForm({ ...partForm, sport_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={partForm.student_id || ''} onChange={(val) => setPartForm({ ...partForm, student_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Position</label><input className="erp-form-input" value={partForm.role_position || ''} onChange={(e) => setPartForm({ ...partForm, role_position: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Achievement</label><input className="erp-form-input" value={partForm.achievement || ''} onChange={(e) => setPartForm({ ...partForm, achievement: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Status (Master)</label><SearchableSelect options={sportsStatuses} value={partForm.status_code || ''} onChange={(val) => setPartForm({ ...partForm, status_code: val })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'MATCH_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Matches
            </button>
            <h2 className="erp-card-title">Schedule Match &amp; Book Sports Ground</h2>
          </div>
          <button type="submit" form="match-form" className="erp-btn-primary">
            <Save size={15} /> Book Ground &amp; Match
          </button>
        </div>

        <form id="match-form" onSubmit={saveMatch} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Tournament or Match Title *</label><input className="erp-form-input" required value={matchForm.title || ''} onChange={(e) => setMatchForm({ ...matchForm, title: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Sport Discipline *</label><input className="erp-form-input" required value={matchForm.sport || ''} onChange={(e) => setMatchForm({ ...matchForm, sport: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Ground or Court *</label><input className="erp-form-input" required value={matchForm.ground || ''} onChange={(e) => setMatchForm({ ...matchForm, ground: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Date *</label><input type="date" className="erp-form-input" required value={matchForm.match_date || ''} onChange={(e) => setMatchForm({ ...matchForm, match_date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Time Slot</label><input className="erp-form-input" value={matchForm.time_slot || ''} onChange={(e) => setMatchForm({ ...matchForm, time_slot: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Sports Equipment Kit</label><input className="erp-form-input" value={matchForm.equipment_kit || ''} onChange={(e) => setMatchForm({ ...matchForm, equipment_kit: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Trophy size={18} color="#0284c7" />
          Sports &amp; Activity Clubs
        </h2>
        <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={handleExport}>
          <Download size={14} /> Export Excel
        </button>
      </div>

      <div className="erp-tabs">
        <button type="button" className={`erp-tab-btn ${subTab === 'participants' ? 'active' : ''}`} onClick={() => { setSubTab('participants'); setPage(1); setSearch(''); }}>
          Student Participation &amp; Medals ({filteredParticipants.length})
        </button>
        <button type="button" className={`erp-tab-btn ${subTab === 'clubs' ? 'active' : ''}`} onClick={() => { setSubTab('clubs'); setPage(1); setSearch(''); }}>
          Sports &amp; Clubs Directory ({tenantClubs.length})
        </button>
        <button type="button" className={`erp-tab-btn ${subTab === 'matches' ? 'active' : ''}`} onClick={() => { setSubTab('matches'); setPage(1); setSearch(''); }}>
          <Calendar size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} /> Match Fixtures &amp; Ground Booking ({matches.length})
        </button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={subTab === 'clubs' ? 'Search club, coach, category...' : subTab === 'matches' ? 'Search match, ground, equipment...' : 'Search student, club, achievement...'}
        statusOptions={subTab === 'participants' ? sportsStatuses : []}
        statusValue={statusFilter}
        onStatusChange={subTab === 'participants' ? (val) => { setStatusFilter(val); setPage(1); } : undefined}
        actionLabel={canManage ? (subTab === 'clubs' ? 'Add Club' : subTab === 'matches' ? 'Book Ground & Match' : 'Enroll Student') : ''}
        onAction={canManage ? (subTab === 'clubs' ? openAddClub : subTab === 'matches' ? openAddMatch : openAddParticipant) : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'clubs' ? (
              <tr>
                <th>Club</th>
                <th>Category</th>
                <th>Coach</th>
                <th>Schedule</th>
                <th>Venue</th>
                <th>Seats</th>
                {(canManage || canDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            ) : subTab === 'matches' ? (
              <tr>
                <th>Match or Event</th>
                <th>Sport</th>
                <th>Ground Slot</th>
                <th>Date &amp; Time</th>
                <th>Equipment Kit</th>
                <th>Booking</th>
              </tr>
            ) : (
              <tr>
                <th>Student</th>
                <th>Club</th>
                <th>Position</th>
                <th>Achievement</th>
                <th>Status</th>
                {(canManage || canDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={7} className="erp-empty-cell">No sports records found.</td></tr>
            ) : subTab === 'clubs' ? (
              paginatedRows.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td><span className="erp-status-pill pill-blue">{c.category}</span></td>
                  <td>{c.coach_name}</td>
                  <td>{c.schedule}</td>
                  <td>{c.venue}</td>
                  <td>{c.max_seats}</td>
                  {(canManage || canDelete) && (
                    <td>
                      <div className="erp-actions-group">
                        {canManage && (
                          <button type="button" className="erp-btn-icon btn-edit" title="Edit Club" onClick={() => openEditClub(c)}>
                            <Edit3 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" className="erp-btn-icon btn-delete" title="Delete Club" onClick={() => deleteClub(c)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : subTab === 'matches' ? (
              paginatedRows.map((m) => (
                <tr key={m.id}>
                  <td><strong>{m.title}</strong></td>
                  <td><span className="erp-status-pill pill-purple">{m.sport}</span></td>
                  <td>{m.ground}</td>
                  <td>{m.match_date} <div style={{ fontSize: 11, color: '#64748b' }}>{m.time_slot}</div></td>
                  <td>{m.equipment_kit}</td>
                  <td>
                    <span className={`erp-status-pill ${m.status === 'CONFIRMED' ? 'pill-green' : 'pill-blue'}`}>
                      {m.status === 'CONFIRMED' ? 'Ground Confirmed' : 'Scheduled'}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              paginatedRows.map((p) => {
                const stu = tenantStudents.find((s) => s.id === p.student_id);
                const club = tenantClubs.find((c) => c.id === p.sport_id);
                if (viewMode === 'MATCH_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Matches
            </button>
            <h2 className="erp-card-title">Schedule Match &amp; Book Sports Ground</h2>
          </div>
          <button type="submit" form="match-form" className="erp-btn-primary">
            <Save size={15} /> Book Ground &amp; Match
          </button>
        </div>

        <form id="match-form" onSubmit={saveMatch} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Tournament or Match Title *</label><input className="erp-form-input" required value={matchForm.title || ''} onChange={(e) => setMatchForm({ ...matchForm, title: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Sport Discipline *</label><input className="erp-form-input" required value={matchForm.sport || ''} onChange={(e) => setMatchForm({ ...matchForm, sport: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Ground or Court *</label><input className="erp-form-input" required value={matchForm.ground || ''} onChange={(e) => setMatchForm({ ...matchForm, ground: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Date *</label><input type="date" className="erp-form-input" required value={matchForm.match_date || ''} onChange={(e) => setMatchForm({ ...matchForm, match_date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Time Slot</label><input className="erp-form-input" value={matchForm.time_slot || ''} onChange={(e) => setMatchForm({ ...matchForm, time_slot: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Sports Equipment Kit</label><input className="erp-form-input" value={matchForm.equipment_kit || ''} onChange={(e) => setMatchForm({ ...matchForm, equipment_kit: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{stu?.full_name || p.student_id}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>Roll: {stu?.roll_no}</div>
                    </td>
                    <td><strong>{club?.name || p.sport_id}</strong></td>
                    <td>{p.role_position || '-'}</td>
                    <td>{p.achievement || '-'}</td>
                    <td><StatusBadge moduleKey="SPORTS" statusCode={p.status_code} /></td>
                    {(canManage || canDelete) && (
                      <td>
                        <div className="erp-actions-group">
                          {canManage && (
                            <div style={{ minWidth: 150 }}>
                              <SearchableSelect options={sportsStatuses} value={p.status_code} onChange={(val) => updateSportStatus(p.id, val)} />
                            </div>
                          )}
                          {canManage && (
                            <button type="button" className="erp-btn-icon btn-edit" title="Edit Enrollment" onClick={() => openEditParticipant(p)}>
                              <Edit3 size={14} />
                            </button>
                          )}
                          {canDelete && (
                            <button type="button" className="erp-btn-icon btn-delete" title="Remove Enrollment" onClick={() => deleteParticipant(p)}>
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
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
