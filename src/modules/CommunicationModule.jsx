import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bell, CalendarDays, MessageSquare, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { showSuccess } from '../utils/swal';

export default function CommunicationModule({ mode = 'notices' }) {
  const { currentUser, activeTenantId, notices, setNotices, events, setEvents, hasPermission } = useApp();

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM'
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [noticeForm, setNoticeForm] = useState({ title: '', target_role: 'ALL', channel: 'App + WhatsApp', message: '' });
  const [eventForm, setEventForm] = useState({ title: '', event_type: 'Academic Event', date: '2026-12-20', description: '' });

  const canCreate = hasPermission(mode === 'notices' ? 'notices' : 'events', 'create');

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = mode === 'notices' ? notices.filter((n) => n.tenant_id === activeTenantId) : events.filter((e) => e.tenant_id === activeTenantId);
    if (!q) return base;
    return base.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  }, [mode, notices, events, activeTenantId, search]);

  const { rows: paginatedRows, safePage } = paginateItems(list, page, pageSize);

  const openCreate = () => {
    if (mode === 'notices') {
      setNoticeForm({ title: '', target_role: 'ALL', channel: 'App + WhatsApp', message: '' });
    } else {
      setEventForm({ title: '', event_type: 'Academic Event', date: new Date().toISOString().slice(0, 10), description: '' });
    }
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (mode === 'notices') {
      setNotices((prev) => [{ ...noticeForm, id: `NTC-${Date.now()}`, tenant_id: activeTenantId, date: new Date().toISOString().slice(0, 10), posted_by: currentUser?.name }, ...prev]);
      showSuccess('Notification Dispatched', `Broadcast queued via ${noticeForm.channel}.`);
    } else {
      setEvents((prev) => [{ ...eventForm, id: `EVT-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      showSuccess('Event / Holiday Added');
    }
    setViewMode('LIST');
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
              {mode === 'notices' ? 'Broadcast Notice / WhatsApp Alert' : 'Add Event / Official Holiday'}
            </h2>
          </div>
          <button type="submit" form="comm-form" className="erp-btn-primary">
            <Save size={15} /> Publish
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
                <SearchableSelect options={[{ value: 'ALL', label: 'All Portals' }, { value: 'PARENT', label: 'Parents Only' }, { value: 'STUDENT', label: 'Students Only' }, { value: 'TEACHER', label: 'Teachers Only' }]} value={noticeForm.target_role} onChange={(val) => setNoticeForm({ ...noticeForm, target_role: val })} />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Delivery Channel *</label>
                <SearchableSelect options={[{ value: 'App + WhatsApp', label: 'In-App + WhatsApp' }, { value: 'WhatsApp', label: 'WhatsApp Only' }, { value: 'App + Email + WhatsApp', label: 'All Channels' }]} value={noticeForm.channel} onChange={(val) => setNoticeForm({ ...noticeForm, channel: val })} />
              </div>
              <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="erp-form-label">Message *</label>
                <textarea rows={4} className="erp-form-textarea" required value={noticeForm.message} onChange={(e) => setNoticeForm({ ...noticeForm, message: e.target.value })} placeholder="Write clear announcement message..." />
              </div>
            </>
          ) : (
            <>
              <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="erp-form-label">Event / Holiday Title *</label>
                <input className="erp-form-input" required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} placeholder="e.g. Annual Sports Meet" />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Category *</label>
                <SearchableSelect options={[{ value: 'Academic Event', label: 'Academic Event' }, { value: 'Holiday', label: 'Official Holiday' }, { value: 'Placement', label: 'Placement / Seminar' }]} value={eventForm.event_type} onChange={(val) => setEventForm({ ...eventForm, event_type: val })} />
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
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {mode === 'notices' ? <Bell size={18} color="#0284c7" /> : <CalendarDays size={18} color="#0284c7" />}
          {mode === 'notices' ? 'Notices, Announcements & WhatsApp Alerts' : 'Events & Holiday Calendar'}
        </h2>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={mode === 'notices' ? 'Search notices...' : 'Search events or holidays...'}
        actionLabel={canCreate ? (mode === 'notices' ? 'Send Notice' : 'Add Event / Holiday') : ''}
        onAction={canCreate ? openCreate : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {mode === 'notices' ? (
              <tr><th>Date</th><th>Title &amp; Message</th><th>Target Audience</th><th>Channel</th><th>Posted By</th></tr>
            ) : (
              <tr><th>Date</th><th>Event / Holiday</th><th>Category</th><th>Description</th></tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={5} className="erp-empty-cell">No records found.</td></tr>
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
                </tr>
              ))
            ) : (
              paginatedRows.map((ev) => (
                <tr key={ev.id}>
                  <td><strong>{ev.date}</strong></td>
                  <td><strong>{ev.title}</strong></td>
                  <td><span className="erp-status-pill pill-purple">{ev.event_type}</span></td>
                  <td>{ev.description}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={safePage} totalItems={list.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
