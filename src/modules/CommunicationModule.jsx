import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bell, CalendarDays, Download, Edit3, MessageSquare, Save, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { exportToExcel } from '../utils/excel';
import { confirmAction, showSuccess, showToast } from '../utils/swal';

export default function CommunicationModule({ mode = 'notices' }) {
  const { currentUser, activeTenantId, users, students, notices, setNotices, events, setEvents, hasPermission } = useApp();

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM'
  const [calendarView, setCalendarView] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [noticeForm, setNoticeForm] = useState({ title: '', target_role: 'ALL', selected_recipients: [], channel: 'WhatsApp', message: '' });
  const [eventForm, setEventForm] = useState({ title: '', event_type: 'Academic Event', date: '2026-12-20', description: '' });

  const modKey = mode === 'notices' ? 'notices' : 'events';
  const canCreate = hasPermission(modKey, 'create');
  const canEdit = hasPermission(modKey, 'edit') || canCreate;
  const canDelete = hasPermission(modKey, 'delete');

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = mode === 'notices' ? notices.filter((n) => n.tenant_id === activeTenantId) : events.filter((e) => e.tenant_id === activeTenantId);
    return base
      .filter((item) => mode !== 'events' || !categoryFilter || item.event_type === categoryFilter)
      .filter((item) => !q || JSON.stringify(item).toLowerCase().includes(q));
  }, [mode, notices, events, activeTenantId, categoryFilter, search]);

  const { rows: paginatedRows, safePage } = paginateItems(list, page, pageSize);

  const openCreate = () => {
    setEditingId(null);
    if (mode === 'notices') {
      setNoticeForm({ title: '', target_role: 'ALL', channel: 'WhatsApp', message: '' });
    } else {
      setEventForm({ title: '', event_type: 'Academic Event', date: new Date().toISOString().slice(0, 10), description: '' });
    }
    setViewMode('FORM');
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    if (mode === 'notices') {
      setNoticeForm({ ...item });
    } else {
      setEventForm({ ...item });
    }
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (mode === 'notices') {
      if (editingId) {
        setNotices((prev) => prev.map((n) => (n.id === editingId ? { ...noticeForm, id: editingId } : n)));
        showSuccess('Notice Updated');
      } else {
        setNotices((prev) => [{ ...noticeForm, id: `NTC-${Date.now()}`, tenant_id: activeTenantId, date: new Date().toISOString().slice(0, 10), posted_by: currentUser?.name }, ...prev]);
        showSuccess('Notification Dispatched', `Broadcast queued via ${noticeForm.channel}.`);
      }
    } else if (editingId) {
      setEvents((prev) => prev.map((ev) => (ev.id === editingId ? { ...eventForm, id: editingId } : ev)));
      showSuccess('Event Updated');
    } else {
      setEvents((prev) => [{ ...eventForm, id: `EVT-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      showSuccess('Event Added');
    }
    setViewMode('LIST');
  };

  const handleDelete = async (item) => {
    const ok = await confirmAction({
      title: `Delete "${item.title}"?`,
      text: 'This record will be removed.',
      confirmButtonText: 'Yes, Delete',
      confirmButtonColor: '#ef4444',
    });
    if (!ok) return;
    if (mode === 'notices') {
      setNotices((prev) => prev.filter((n) => n.id !== item.id));
    } else {
      setEvents((prev) => prev.filter((ev) => ev.id !== item.id));
    }
    showToast('Deleted', 'warning');
  };

  const handleExport = () => {
    if (mode === 'notices') {
      exportToExcel({
        fileName: 'notices_broadcasts',
        sheetName: 'Notices',
        columns: [
          { header: 'Date', key: 'date' },
          { header: 'Title', key: 'title' },
          { header: 'Message', key: 'message' },
          { header: 'Target Role', key: 'target_role' },
          { header: 'Channel', key: 'channel' },
          { header: 'Posted By', key: 'posted_by' },
        ],
        rows: list,
      });
    } else {
      exportToExcel({
        fileName: 'events_calendar',
        sheetName: 'Events',
        columns: [
          { header: 'Date', key: 'date' },
          { header: 'Title', key: 'title' },
          { header: 'Category', key: 'event_type' },
          { header: 'Description', key: 'description' },
        ],
        rows: list,
      });
    }
    showSuccess('Exported to Excel');
  };

  if (viewMode === 'FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back
            </button>
            <h2 className="erp-card-title">
              {mode === 'notices'
                ? editingId ? 'Edit Notice' : 'Broadcast Notice'
                : editingId ? 'Edit Event' : 'Add Calendar Event'}
            </h2>
          </div>
          <button type="submit" form="comm-form" className="erp-btn-primary">
            <Save size={15} /> {editingId ? 'Save Changes' : 'Publish'}
          </button>
        </div>

        <form id="comm-form" onSubmit={handleSave} className="erp-form-grid">
          {mode === 'notices' ? (
            <>
              <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="erp-form-label">Notice Title *</label>
                <input className="erp-form-input" required value={noticeForm.title} onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })} placeholder="e.g. Winter Vacation Schedule" />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Target Audience *</label>
                <SearchableSelect options={[{ value: 'ALL', label: 'All Portals' }, { value: 'PARENT', label: 'Parents Only' }, { value: 'STUDENT', label: 'Students Only' }, { value: 'TEACHER', label: 'Faculty Only' }, { value: 'SPECIFIC', label: 'Select Specific Members' }]} value={noticeForm.target_role} onChange={(val) => setNoticeForm({ ...noticeForm, target_role: val })} />
              </div>
              {noticeForm.target_role === 'SPECIFIC' && (
                <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="erp-form-label">Select Individual Staff &amp; Students</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, maxHeight: 130, overflowY: 'auto', padding: 10, border: '1px solid #cbd5e1', borderRadius: 8, background: '#f8fafc' }}>
                    {[
                      ...users.filter((u) => u.tenant_id === activeTenantId && u.is_active).map((u) => ({ id: u.id, label: `${u.name} (${u.role})` })),
                      ...students.filter((s) => s.tenant_id === activeTenantId).map((s) => ({ id: s.id, label: `${s.full_name} (Student)` })),
                    ].map((rec) => {
                      const chosen = (noticeForm.selected_recipients || []).includes(rec.id);
                      return (
                        <label key={rec.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, padding: '3px 8px', borderRadius: 6, background: chosen ? '#dbeafe' : '#fff', border: '1px solid #cbd5e1', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={chosen}
                            onChange={() =>
                              setNoticeForm((prev) => ({
                                ...prev,
                                selected_recipients: chosen
                                  ? (prev.selected_recipients || []).filter((id) => id !== rec.id)
                                  : [...(prev.selected_recipients || []), rec.id],
                              }))
                            }
                          />
                          {rec.label}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="erp-form-group">
                <label className="erp-form-label">Delivery Channel *</label>
                <SearchableSelect options={[{ value: 'WhatsApp', label: 'WhatsApp' }, { value: 'In-App', label: 'In-App Alert' }, { value: 'All Channels', label: 'All Channels' }]} value={noticeForm.channel} onChange={(val) => setNoticeForm({ ...noticeForm, channel: val })} />
              </div>
              <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="erp-form-label">Message *</label>
                <textarea rows={4} className="erp-form-textarea" required value={noticeForm.message} onChange={(e) => setNoticeForm({ ...noticeForm, message: e.target.value })} placeholder="Write clear announcement message..." />
              </div>
            </>
          ) : (
            <>
              <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="erp-form-label">Event Title *</label>
                <input className="erp-form-input" required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} placeholder="e.g. Annual Sports Meet" />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Category *</label>
                <SearchableSelect options={[{ value: 'Academic Event', label: 'Academic Event' }, { value: 'Holiday', label: 'Official Holiday' }, { value: 'Placement', label: 'Seminar' }]} value={eventForm.event_type} onChange={(val) => setEventForm({ ...eventForm, event_type: val })} />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Date *</label>
                <input type="date" className="erp-form-input" required value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} />
              </div>
              <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="erp-form-label">Description</label>
                <textarea rows={4} className="erp-form-textarea" value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} placeholder="Venue, timings, and details..." />
              </div>
            </>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {mode === 'notices' ? <Bell size={18} color="#0284c7" /> : <CalendarDays size={18} color="#0284c7" />}
          {mode === 'notices' ? 'Notices & WhatsApp Alerts' : 'Events Calendar'}
        </h2>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {mode === 'events' && (
            <button
              type="button"
              className={calendarView ? 'erp-btn-primary erp-btn-sm' : 'erp-btn-secondary erp-btn-sm'}
              onClick={() => setCalendarView(!calendarView)}
            >
              <CalendarDays size={14} /> {calendarView ? 'Table View' : 'Calendar Grid'}
            </button>
          )}
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={handleExport}>
            <Download size={14} /> Export Excel
          </button>
        </div>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={mode === 'notices' ? 'Search notices...' : 'Search events...'}
        extraFilters={
          mode === 'events' && (
            <div style={{ minWidth: 180 }}>
              <SearchableSelect
                options={[
                  { value: '', label: 'All Categories' },
                  { value: 'Academic Event', label: 'Academic Event' },
                  { value: 'Holiday', label: 'Official Holiday' },
                  { value: 'Placement', label: 'Seminar' },
                ]}
                value={categoryFilter}
                onChange={(val) => { setCategoryFilter(val); setPage(1); }}
              />
            </div>
          )
        }
        actionLabel={canCreate ? (mode === 'notices' ? 'Send Notice' : 'Add Event') : ''}
        onAction={canCreate ? openCreate : null}
      />

      {mode === 'events' && calendarView ? (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 10, color: '#0f172a' }}>
            December 2026 — Monthly School Calendar Grid
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 8 }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} style={{ textAlign: 'center', fontWeight: 700, fontSize: 12, color: '#475569', padding: '4px 0' }}>{d}</div>
            ))}
            {Array.from({ length: 31 }, (_, i) => {
              const dayNum = i + 1;
              const iso = `2026-12-${String(dayNum).padStart(2, '0')}`;
              const dayEvents = list.filter((ev) => ev.date === iso);
              return (
                <div
                  key={iso}
                  style={{
                    minHeight: 74,
                    padding: 8,
                    borderRadius: 10,
                    border: dayEvents.length > 0 ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
                    background: dayEvents.length > 0 ? '#f0f9ff' : '#ffffff',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 12, color: '#0f172a', marginBottom: 4 }}>{dayNum}</div>
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        fontSize: 10.5,
                        padding: '2px 5px',
                        borderRadius: 6,
                        marginTop: 2,
                        background: ev.event_type === 'Holiday' ? '#fef2f2' : '#dbeafe',
                        color: ev.event_type === 'Holiday' ? '#b91c1c' : '#1d4ed8',
                        fontWeight: 600,
                      }}
                    >
                      {ev.title}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div className="erp-table-responsive">
            <table className="erp-table">
          <thead>
            {mode === 'notices' ? (
              <tr><th>Date</th><th>Title &amp; Message</th><th>Audience</th><th>Channel</th><th>Posted By</th>{(canEdit || canDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}</tr>
            ) : (
              <tr><th>Date</th><th>Event</th><th>Category</th><th>Description</th>{(canEdit || canDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}</tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={6} className="erp-empty-cell">No records found.</td></tr>
            ) : mode === 'notices' ? (
              paginatedRows.map((n) => (
                <tr key={n.id}>
                  <td><strong>{n.date}</strong></td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{n.title}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{n.message}</div>
                  </td>
                  <td><span className="erp-status-pill pill-blue">{n.target_role}</span></td>
                  <td><span className="erp-status-pill pill-teal"><MessageSquare size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />{n.channel}</span></td>
                  <td>{n.posted_by}</td>
                  {(canEdit || canDelete) && (
                    <td>
                      <div className="erp-actions-group">
                        {canEdit && (
                          <button type="button" className="erp-btn-icon btn-edit" title="Edit Notice" onClick={() => openEdit(n)}>
                            <Edit3 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" className="erp-btn-icon btn-delete" title="Delete Notice" onClick={() => handleDelete(n)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              paginatedRows.map((ev) => (
                <tr key={ev.id}>
                  <td><strong>{ev.date}</strong></td>
                  <td><strong>{ev.title}</strong></td>
                  <td><span className="erp-status-pill pill-purple">{ev.event_type}</span></td>
                  <td>{ev.description}</td>
                  {(canEdit || canDelete) && (
                    <td>
                      <div className="erp-actions-group">
                        {canEdit && (
                          <button type="button" className="erp-btn-icon btn-edit" title="Edit Event" onClick={() => openEdit(ev)}>
                            <Edit3 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" className="erp-btn-icon btn-delete" title="Delete Event" onClick={() => handleDelete(ev)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

          <Pagination currentPage={safePage} totalItems={list.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      )}
    </div>
  );
}
