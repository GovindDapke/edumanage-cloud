import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, Edit3, FlaskConical, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import { exportToExcel } from '../utils/excel';
import { confirmAction, showSuccess, showToast } from '../utils/swal';

export default function LabModule() {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    programs,
    labItems,
    setLabItems,
    labIssues,
    setLabIssues,
    labBookings,
    setLabBookings,
    labMaintenance,
    setLabMaintenance,
    hasPermission,
  } = useApp();

  const [subTab, setSubTab] = useState('inventory'); // 'inventory' | 'issues' | 'bookings' | 'safety'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'ITEM_FORM' | 'ISSUE_FORM' | 'BOOK_FORM' | 'MAINT_FORM'
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [itemForm, setItemForm] = useState({});
  const [issueForm, setIssueForm] = useState({});
  const [bookForm, setBookForm] = useState({});
  const [maintForm, setMaintForm] = useState({});

  const canManage = hasPermission('lab', 'create') || hasPermission('lab', 'edit');
  const canDelete = hasPermission('lab', 'delete');
  const programLabel = activeInstitution?.program_label || 'Class';
  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantItems = labItems.filter((i) => i.tenant_id === activeTenantId);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    let base = [];
    if (subTab === 'inventory') base = tenantItems;
    else if (subTab === 'issues') base = labIssues.filter((x) => x.tenant_id === activeTenantId);
    else if (subTab === 'bookings') base = labBookings.filter((x) => x.tenant_id === activeTenantId);
    else base = labMaintenance.filter((x) => x.tenant_id === activeTenantId);
    if (!q) return base;
    return base.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  }, [subTab, tenantItems, labIssues, labBookings, labMaintenance, activeTenantId, search]);

  const { rows: paginatedRows, safePage } = paginateItems(filteredList, page, pageSize);
  const getItem = (id) => tenantItems.find((i) => i.id === id);

  const openAdd = () => {
    setEditingId(null);
    const today = new Date().toISOString().slice(0, 10);
    if (subTab === 'inventory') {
      setItemForm({ item_code: '', name: '', lab_category: 'Physics', total_qty: 10, available_qty: 10, condition: 'GOOD', safety_notes: '' });
      setViewMode('ITEM_FORM');
    } else if (subTab === 'issues') {
      setIssueForm({ item_id: tenantItems[0]?.id || '', issued_to: '', qty: 1, issue_date: today, due_date: '2026-12-10', status: 'ISSUED' });
      setViewMode('ISSUE_FORM');
    } else if (subTab === 'bookings') {
      setBookForm({ lab_name: 'Physics Lab', program_id: tenantPrograms[0]?.id || '', faculty_name: currentUser?.name || '', date: today, time_slot: '10:30 AM - 12:00 PM', experiment: '', status: 'PENDING' });
      setViewMode('BOOK_FORM');
    } else {
      setMaintForm({ item_id: tenantItems[0]?.id || '', check_type: 'Safety Inspection', date: today, findings: '', compliance_status: 'VERIFIED' });
      setViewMode('MAINT_FORM');
    }
  };

  const handleReturnLabIssue = (issue) => {
    setLabIssues((prev) => prev.map((x) => (x.id === issue.id ? { ...x, status: 'RETURNED' } : x)));
    setLabItems((prev) =>
      prev.map((it) => (it.id === issue.item_id ? { ...it, available_qty: Number(it.available_qty) + Number(issue.qty || 1) } : it))
    );
    showToast('Lab equipment returned');
  };

  const handleExport = () => {
    exportToExcel({
      fileName: `laboratory_${subTab}`,
      sheetName: subTab,
      columns:
        subTab === 'inventory'
          ? [
              { header: 'Code', key: 'item_code' },
              { header: 'Item Name', key: 'name' },
              { header: 'Lab Category', key: 'lab_category' },
              { header: 'Total Qty', key: 'total_qty' },
              { header: 'Available', key: 'available_qty' },
              { header: 'Condition', key: 'condition' },
            ]
          : [
              { header: 'ID', key: 'id' },
              { header: 'Date', get: (r) => r.date || r.issue_date },
              { header: 'Details', get: (r) => r.experiment || r.findings || r.issued_to },
              { header: 'Status', get: (r) => r.status || r.compliance_status },
            ],
      rows: filteredList,
    });
    showSuccess('Lab Data Exported');
  };

  if (viewMode === 'ITEM_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">{editingId ? 'Edit Lab Equipment' : 'Add Lab Equipment'}</h2>
          </div>
          <button type="submit" form="lab-item-form" className="erp-btn-primary"><Save size={15} /> Save Item</button>
        </div>
        <form
          id="lab-item-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (editingId) {
              setLabItems((prev) => prev.map((x) => (x.id === editingId ? { ...x, ...itemForm } : x)));
              showSuccess('Lab Equipment Updated');
            } else {
              setLabItems((prev) => [{ ...itemForm, id: `LAB-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
              showSuccess('Lab Equipment Added');
            }
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Item Code *</label><input className="erp-form-input" required value={itemForm.item_code || ''} onChange={(e) => setItemForm({ ...itemForm, item_code: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Equipment Name *</label><input className="erp-form-input" required value={itemForm.name || ''} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Lab Category *</label><SearchableSelect options={[{ value: 'Physics', label: 'Physics' }, { value: 'Chemistry', label: 'Chemistry' }, { value: 'Biology', label: 'Biology' }, { value: 'Computer', label: 'Computer' }]} value={itemForm.lab_category || 'Physics'} onChange={(val) => setItemForm({ ...itemForm, lab_category: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Total Stock *</label><input type="number" min={1} className="erp-form-input" required value={itemForm.total_qty || 1} onChange={(e) => setItemForm({ ...itemForm, total_qty: Number(e.target.value), available_qty: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Condition</label><SearchableSelect options={[{ value: 'GOOD', label: 'Good' }, { value: 'NEEDS_SERVICE', label: 'Needs Service' }, { value: 'DAMAGED', label: 'Damaged' }]} value={itemForm.condition || 'GOOD'} onChange={(val) => setItemForm({ ...itemForm, condition: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Safety Notes</label><input className="erp-form-input" value={itemForm.safety_notes || ''} onChange={(e) => setItemForm({ ...itemForm, safety_notes: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'ISSUE_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Issue Lab Equipment</h2>
          </div>
          <button type="submit" form="lab-issue-form" className="erp-btn-primary"><Save size={15} /> Issue Item</button>
        </div>
        <form
          id="lab-issue-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setLabIssues((prev) => [{ ...issueForm, id: `LI-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
            setLabItems((prev) => prev.map((it) => (it.id === issueForm.item_id ? { ...it, available_qty: Math.max(0, Number(it.available_qty) - Number(issueForm.qty || 1)) } : it)));
            showSuccess('Lab Issue Slip Generated');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Equipment *</label><SearchableSelect options={tenantItems.map((i) => ({ value: i.id, label: i.name, sublabel: `${i.available_qty} avail` }))} value={issueForm.item_id || ''} onChange={(val) => setIssueForm({ ...issueForm, item_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Issued To (Teacher or Student) *</label><input className="erp-form-input" required value={issueForm.issued_to || ''} onChange={(e) => setIssueForm({ ...issueForm, issued_to: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Quantity *</label><input type="number" min={1} className="erp-form-input" required value={issueForm.qty || 1} onChange={(e) => setIssueForm({ ...issueForm, qty: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Due Date *</label><input type="date" className="erp-form-input" required value={issueForm.due_date || ''} onChange={(e) => setIssueForm({ ...issueForm, due_date: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'BOOK_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Request Lab Slot</h2>
          </div>
          <button type="submit" form="lab-book-form" className="erp-btn-primary"><Save size={15} /> Submit Booking</button>
        </div>
        <form
          id="lab-book-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setLabBookings((prev) => [{ ...bookForm, id: `LB-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
            showSuccess('Lab Booking Submitted');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Lab *</label><SearchableSelect options={[{ value: 'Physics Lab', label: 'Physics Lab' }, { value: 'Chemistry Lab', label: 'Chemistry Lab' }, { value: 'Computer Lab', label: 'Computer Lab' }]} value={bookForm.lab_name || ''} onChange={(val) => setBookForm({ ...bookForm, lab_name: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">{programLabel}</label><SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={bookForm.program_id || ''} onChange={(val) => setBookForm({ ...bookForm, program_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Date *</label><input type="date" className="erp-form-input" required value={bookForm.date || ''} onChange={(e) => setBookForm({ ...bookForm, date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Time Slot *</label><input className="erp-form-input" required value={bookForm.time_slot || ''} onChange={(e) => setBookForm({ ...bookForm, time_slot: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Experiment Title *</label><input className="erp-form-input" required value={bookForm.experiment || ''} onChange={(e) => setBookForm({ ...bookForm, experiment: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'MAINT_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}><ArrowLeft size={14} /> Back</button>
            <h2 className="erp-card-title">Log Maintenance &amp; Safety Check</h2>
          </div>
          <button type="submit" form="lab-maint-form" className="erp-btn-primary"><Save size={15} /> Save Log</button>
        </div>
        <form
          id="lab-maint-form"
          className="erp-form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setLabMaintenance((prev) => [{ ...maintForm, id: `LM-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
            showSuccess('Maintenance Log Saved');
            setViewMode('LIST');
          }}
        >
          <div className="erp-form-group"><label className="erp-form-label">Equipment *</label><SearchableSelect options={tenantItems.map((i) => ({ value: i.id, label: i.name }))} value={maintForm.item_id || ''} onChange={(val) => setMaintForm({ ...maintForm, item_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Check Type</label><input className="erp-form-input" required value={maintForm.check_type || ''} onChange={(e) => setMaintForm({ ...maintForm, check_type: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Date</label><input type="date" className="erp-form-input" required value={maintForm.date || ''} onChange={(e) => setMaintForm({ ...maintForm, date: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Findings &amp; Action *</label><textarea rows={3} className="erp-form-textarea" required value={maintForm.findings || ''} onChange={(e) => setMaintForm({ ...maintForm, findings: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FlaskConical size={18} color="#0284c7" />
          Laboratory Inventory, Bookings &amp; Safety
        </h2>
        <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={handleExport}>
          <Download size={14} /> Export Excel
        </button>
      </div>

      <div className="erp-tabs">
        <button type="button" className={`erp-tab-btn ${subTab === 'inventory' ? 'active' : ''}`} onClick={() => { setSubTab('inventory'); setPage(1); }}>Lab Inventory ({tenantItems.length})</button>
        <button type="button" className={`erp-tab-btn ${subTab === 'issues' ? 'active' : ''}`} onClick={() => { setSubTab('issues'); setPage(1); }}>Issue &amp; Return ({labIssues.filter((x) => x.tenant_id === activeTenantId).length})</button>
        <button type="button" className={`erp-tab-btn ${subTab === 'bookings' ? 'active' : ''}`} onClick={() => { setSubTab('bookings'); setPage(1); }}>Lab Bookings ({labBookings.filter((x) => x.tenant_id === activeTenantId).length})</button>
        <button type="button" className={`erp-tab-btn ${subTab === 'safety' ? 'active' : ''}`} onClick={() => { setSubTab('safety'); setPage(1); }}>Maintenance &amp; Safety ({labMaintenance.filter((x) => x.tenant_id === activeTenantId).length})</button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search equipment, category, faculty..."
        actionLabel={canManage || subTab === 'bookings' ? (subTab === 'inventory' ? 'Add Equipment' : subTab === 'issues' ? 'Issue Equipment' : subTab === 'bookings' ? 'Book Lab Slot' : 'Add Safety Log') : ''}
        onAction={canManage || subTab === 'bookings' ? openAdd : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'inventory' ? (
              <tr><th>Code</th><th>Item</th><th>Lab</th><th>Stock</th><th>Condition</th><th>Safety Note</th>{(canManage || canDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}</tr>
            ) : subTab === 'issues' ? (
              <tr><th>Equipment</th><th>Issued To</th><th>Qty</th><th>Issue Date</th><th>Due Date</th><th>Status</th>{canManage && <th style={{ textAlign: 'right' }}>Return</th>}</tr>
            ) : subTab === 'bookings' ? (
              <tr><th>Lab</th><th>Faculty</th><th>Date &amp; Slot</th><th>Experiment</th><th>Status</th>{canManage && <th style={{ textAlign: 'right' }}>Approve</th>}</tr>
            ) : (
              <tr><th>Equipment</th><th>Check Type</th><th>Date</th><th>Findings</th><th>Compliance</th></tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={7} className="erp-empty-cell">No records found.</td></tr>
            ) : subTab === 'inventory' ? (
              paginatedRows.map((it) => (
                <tr key={it.id}>
                  <td><code style={{ color: '#0284c7', fontWeight: 700 }}>{it.item_code}</code></td>
                  <td><strong>{it.name}</strong></td>
                  <td><span className="erp-status-pill pill-blue">{it.lab_category}</span></td>
                  <td><strong>{it.available_qty}</strong> / {it.total_qty}</td>
                  <td><span className={`erp-status-pill ${it.condition === 'GOOD' ? 'pill-green' : 'pill-amber'}`}>{it.condition}</span></td>
                  <td style={{ fontSize: 12, color: '#64748b' }}>{it.safety_notes || '-'}</td>
                  {(canManage || canDelete) && (
                    <td>
                      <div className="erp-actions-group">
                        {canManage && (
                          <button type="button" className="erp-btn-icon btn-edit" onClick={() => { setEditingId(it.id); setItemForm({ ...it }); setViewMode('ITEM_FORM'); }}><Edit3 size={14} /></button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="erp-btn-icon btn-delete"
                            onClick={async () => {
                              const ok = await confirmAction({ title: `Delete ${it.name}?`, confirmButtonText: 'Yes, Delete', confirmButtonColor: '#ef4444' });
                              if (ok) {
                                setLabItems((prev) => prev.filter((x) => x.id !== it.id));
                                showToast('Item deleted', 'warning');
                              }
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : subTab === 'issues' ? (
              paginatedRows.map((is) => (
                <tr key={is.id}>
                  <td><strong>{getItem(is.item_id)?.name || is.item_id}</strong></td>
                  <td>{is.issued_to}</td>
                  <td>{is.qty}</td>
                  <td>{is.issue_date}</td>
                  <td>{is.due_date}</td>
                  <td><span className={`erp-status-pill ${is.status === 'RETURNED' ? 'pill-green' : 'pill-amber'}`}>{is.status}</span></td>
                  {canManage && (
                    <td style={{ textAlign: 'right' }}>
                      {is.status !== 'RETURNED' && (
                        <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => handleReturnLabIssue(is)}>
                          <RotateCcw size={13} /> Return
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            ) : subTab === 'bookings' ? (
              paginatedRows.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.lab_name}</strong></td>
                  <td>{b.faculty_name}</td>
                  <td><strong>{b.date}</strong> • {b.time_slot}</td>
                  <td>{b.experiment}</td>
                  <td><span className={`erp-status-pill ${b.status === 'APPROVED' ? 'pill-green' : 'pill-amber'}`}>{b.status}</span></td>
                  {canManage && (
                    <td style={{ textAlign: 'right' }}>
                      {b.status !== 'APPROVED' && (
                        <button
                          type="button"
                          className="erp-btn-primary erp-btn-sm"
                          onClick={() => {
                            setLabBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: 'APPROVED' } : x)));
                            showToast('Lab slot approved');
                          }}
                        >
                          <CheckCircle2 size={13} /> Approve
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            ) : (
              paginatedRows.map((m) => (
                <tr key={m.id}>
                  <td><strong>{getItem(m.item_id)?.name || m.item_id}</strong></td>
                  <td>{m.check_type}</td>
                  <td>{m.date}</td>
                  <td>{m.findings}</td>
                  <td><span className="erp-status-pill pill-green">{m.compliance_status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={safePage} totalItems={filteredList.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
