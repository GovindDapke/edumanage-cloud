import React, { useMemo, useState } from 'react';
import { Activity, Download, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import { exportToExcel } from '../utils/excel';
import { confirmAction, showSuccess, showToast } from '../utils/swal';

export default function AuditRecycleModule() {
  const {
    activeTenantId,
    activityLogs,
    recycleBin,
    setRecycleBin,
    setStudents,
    setFees,
    setNotices,
    hasPermission,
    logActivity,
  } = useApp();

  const [subTab, setSubTab] = useState('activity'); // 'activity' | 'recycle'
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const canRestore = hasPermission('audit_recycle', 'edit') || hasPermission('audit_recycle', 'create');
  const canPurge = hasPermission('audit_recycle', 'delete');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activityLogs
      .filter((l) => l.tenant_id === activeTenantId || l.tenant_id === 'GLOBAL')
      .filter((l) => !q || JSON.stringify(l).toLowerCase().includes(q));
  }, [activityLogs, activeTenantId, search]);

  const filteredBin = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recycleBin
      .filter((b) => b.tenant_id === activeTenantId || b.tenant_id === 'GLOBAL')
      .filter((b) => !q || JSON.stringify(b).toLowerCase().includes(q));
  }, [recycleBin, activeTenantId, search]);

  const activeRows = subTab === 'activity' ? filteredLogs : filteredBin;
  const { rows: paginatedRows, safePage } = paginateItems(activeRows, page, pageSize);

  const handleRestore = (binItem) => {
    if (binItem.payload) {
      if (binItem.entity_type === 'Student') setStudents((prev) => [binItem.payload, ...prev]);
      else if (binItem.entity_type === 'Fee Invoice') setFees((prev) => [binItem.payload, ...prev]);
      else if (binItem.entity_type === 'Notice') setNotices((prev) => [binItem.payload, ...prev]);
    }
    setRecycleBin((prev) => prev.filter((x) => x.id !== binItem.id));
    logActivity('Recycle Bin', 'Restored Item', `${binItem.entity_type}: ${binItem.label}`);
    showSuccess('Restored from Recycle Bin', `${binItem.label} has been restored.`);
  };

  const handlePermanentDelete = async (binItem) => {
    const ok = await confirmAction({
      title: `Permanently delete "${binItem.label}"?`,
      text: 'This item cannot be recovered after permanent deletion.',
      confirmButtonText: 'Delete Forever',
      confirmButtonColor: '#ef4444',
    });
    if (!ok) return;
    setRecycleBin((prev) => prev.filter((x) => x.id !== binItem.id));
    logActivity('Recycle Bin', 'Permanent Delete', binItem.label);
    showToast('Permanently deleted', 'warning');
  };

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={18} color="#0284c7" />
          Member Activity Audit &amp; 15-Day Recycle Bin
        </h2>
        <button
          type="button"
          className="erp-btn-secondary erp-btn-sm"
          onClick={() => {
            exportToExcel({
              fileName: `audit_${subTab}`,
              sheetName: subTab,
              columns:
                subTab === 'activity'
                  ? [
                      { header: 'Timestamp', key: 'timestamp' },
                      { header: 'Member', key: 'user_name' },
                      { header: 'Role', key: 'role' },
                      { header: 'Module', key: 'module' },
                      { header: 'Action', key: 'action' },
                      { header: 'Details', key: 'details' },
                    ]
                  : [
                      { header: 'Type', key: 'entity_type' },
                      { header: 'Item', key: 'label' },
                      { header: 'Deleted By', key: 'deleted_by' },
                      { header: 'Deleted Date', key: 'deleted_at' },
                      { header: 'Retention', get: (r) => `${r.expires_in_days} days` },
                    ],
              rows: activeRows,
            });
            showSuccess('Audit Data Exported');
          }}
        >
          <Download size={14} /> Export Excel
        </button>
      </div>

      <div className="erp-tabs">
        <button type="button" className={`erp-tab-btn ${subTab === 'activity' ? 'active' : ''}`} onClick={() => { setSubTab('activity'); setPage(1); }}>
          Member Activity Log ({filteredLogs.length})
        </button>
        <button type="button" className={`erp-tab-btn ${subTab === 'recycle' ? 'active' : ''}`} onClick={() => { setSubTab('recycle'); setPage(1); }}>
          15-Day Recycle Bin ({filteredBin.length})
        </button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search member, module, action..."
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'activity' ? (
              <tr><th>Timestamp</th><th>Member</th><th>Role</th><th>Module</th><th>Action</th><th>Details</th></tr>
            ) : (
              <tr><th>Entity</th><th>Item Label</th><th>Deleted By</th><th>Deleted Date</th><th>Auto-Purge</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={6} className="erp-empty-cell">No records found.</td></tr>
            ) : subTab === 'activity' ? (
              paginatedRows.map((log) => (
                <tr key={log.id}>
                  <td style={{ fontSize: 12 }}>{log.timestamp}</td>
                  <td><strong>{log.user_name}</strong></td>
                  <td><span className="erp-status-pill pill-blue">{log.role}</span></td>
                  <td>{log.module}</td>
                  <td><strong>{log.action}</strong></td>
                  <td style={{ color: '#475569' }}>{log.details}</td>
                </tr>
              ))
            ) : (
              paginatedRows.map((b) => (
                <tr key={b.id}>
                  <td><span className="erp-status-pill pill-purple">{b.entity_type}</span></td>
                  <td><strong>{b.label}</strong></td>
                  <td>{b.deleted_by}</td>
                  <td>{b.deleted_at}</td>
                  <td><span className="erp-status-pill pill-amber">{b.expires_in_days} days left</span></td>
                  <td>
                    <div className="erp-actions-group">
                      {canRestore && (
                        <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => handleRestore(b)}>
                          <RotateCcw size={13} /> Restore
                        </button>
                      )}
                      {canPurge && (
                        <button type="button" className="erp-btn-icon btn-delete" title="Delete Permanently" onClick={() => handlePermanentDelete(b)}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={safePage} totalItems={activeRows.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
