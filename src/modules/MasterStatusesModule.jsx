import React, { useMemo, useState } from 'react';
import { ArrowLeft, Edit3, Plus, Power, Save, Sliders } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_COLORS, STATUS_MODULES } from '../data/seedData';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { showSuccess, showToast } from '../utils/swal';

export default function MasterStatusesModule() {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    masterStatuses,
    setMasterStatuses,
    hasPermission,
  } = useApp();

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';
  const canCreate = hasPermission('master_statuses', 'create');
  const canEditStatus = hasPermission('master_statuses', 'edit');
  const canDeleteStatus = hasPermission('master_statuses', 'delete');
  const [selectedModule, setSelectedModule] = useState('STUDENT');
  const [scopeFilter, setScopeFilter] = useState(isSuperAdmin ? 'ALL' : 'CURRENT_TENANT');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [viewMode, setViewMode] = useState('LIST');
  const [editingStatus, setEditingStatus] = useState(null);
  const [formData, setFormData] = useState({
    module_key: 'STUDENT',
    status_code: '',
    label: '',
    color: 'green',
    sort_order: 10,
    is_active: true,
    tenant_id: isSuperAdmin ? 'GLOBAL' : activeTenantId,
  });

  const filteredStatuses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return masterStatuses
      .filter((item) => {
        const matchesModule = !selectedModule || item.module_key === selectedModule;
        const matchesScope = isSuperAdmin
          ? scopeFilter === 'ALL'
            ? true
            : scopeFilter === 'GLOBAL'
            ? item.tenant_id === 'GLOBAL'
            : item.tenant_id === activeTenantId
          : item.tenant_id === 'GLOBAL' || item.tenant_id === activeTenantId;

        const matchesSearch =
          !q ||
          item.label.toLowerCase().includes(q) ||
          item.status_code.toLowerCase().includes(q) ||
          item.module_key.toLowerCase().includes(q);

        return matchesModule && matchesScope && matchesSearch;
      })
      .sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
  }, [masterStatuses, selectedModule, scopeFilter, search, isSuperAdmin, activeTenantId]);

  const { rows: paginatedRows, safePage } = paginateItems(filteredStatuses, page, pageSize);

  const openAdd = () => {
    setEditingStatus(null);
    setFormData({
      module_key: selectedModule || 'STUDENT',
      status_code: '',
      label: '',
      color: 'blue',
      sort_order: filteredStatuses.length + 1,
      is_active: true,
      tenant_id: isSuperAdmin ? 'GLOBAL' : activeTenantId,
    });
    setViewMode('FORM');
  };

  const openEdit = (row) => {
    setEditingStatus(row);
    setFormData({ ...row });
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    const cleanCode = formData.status_code.trim().toUpperCase().replace(/\s+/g, '_');

    if (editingStatus) {
      setMasterStatuses((prev) =>
        prev.map((s) =>
          s.id === editingStatus.id
            ? { ...formData, id: editingStatus.id, status_code: cleanCode }
            : s
        )
      );
      showSuccess('Master Status Updated', `"${formData.label}" updated across all dropdowns.`);
    } else {
      setMasterStatuses((prev) => [
        ...prev,
        {
          ...formData,
          id: `MS-${Date.now()}`,
          status_code: cleanCode,
        },
      ]);
      showSuccess(
        'Master Status Added',
        `"${formData.label}" is now live in ${formData.module_key} dropdowns.`
      );
    }
    setViewMode('LIST');
  };

  const toggleActive = (row) => {
    setMasterStatuses((prev) =>
      prev.map((s) => (s.id === row.id ? { ...s, is_active: !s.is_active } : s))
    );
    showToast(`${row.label} ${row.is_active ? 'Deactivated' : 'Activated'}`);
  };

  if (viewMode === 'FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Statuses
            </button>
            <h2 className="erp-card-title">
              {editingStatus ? `Edit Master Status — ${editingStatus.label}` : 'Add Custom Master Status'}
            </h2>
          </div>
          <button type="submit" form="status-form" className="erp-btn-primary">
            <Save size={15} /> Save Status
          </button>
        </div>

        <form id="status-form" onSubmit={handleSave} className="erp-form-grid">
          <div className="erp-form-group">
            <label className="erp-form-label">Target Module *</label>
            <SearchableSelect
              options={STATUS_MODULES.map((m) => ({ value: m.key, label: m.label }))}
              value={formData.module_key}
              onChange={(val) => setFormData({ ...formData, module_key: val })}
              disabled={Boolean(editingStatus)}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Tenant Scope</label>
            <SearchableSelect
              options={
                isSuperAdmin
                  ? [
                      { value: 'GLOBAL', label: 'Global Default (All Institutions)' },
                      ...(activeTenantId
                        ? [{ value: activeTenantId, label: `Only ${activeInstitution?.name}` }]
                        : []),
                    ]
                  : [{ value: activeTenantId, label: `${activeInstitution?.name} (Custom)` }]
              }
              value={formData.tenant_id}
              onChange={(val) => setFormData({ ...formData, tenant_id: val })}
              disabled={Boolean(editingStatus) || !isSuperAdmin}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Status Label *</label>
            <input
              className="erp-form-input"
              required
              value={formData.label}
              onChange={(e) => setFormData({ ...formData, label: e.target.value })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Status Code *</label>
            <input
              className="erp-form-input"
              required
              value={formData.status_code}
              onChange={(e) => setFormData({ ...formData, status_code: e.target.value })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Badge Color *</label>
            <SearchableSelect
              options={STATUS_COLORS}
              value={formData.color}
              onChange={(val) => setFormData({ ...formData, color: val })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Sort Order</label>
            <input
              type="number"
              className="erp-form-input"
              value={formData.sort_order}
              onChange={(e) => setFormData({ ...formData, sort_order: Number(e.target.value) })}
            />
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <div>
          <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sliders size={18} color="#0284c7" />
            Master Statuses Table (Multi-Tenant Dropdown Configurator)
          </h2>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
            Every dropdown and status pill across the entire project reads from this table.
          </div>
        </div>
        {canCreate && (
          <button type="button" className="erp-btn-primary" onClick={openAdd}>
            <Plus size={15} /> Add Custom Status
          </button>
        )}
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search status label or code..."
        extraFilters={
          <>
            <div style={{ minWidth: 230 }}>
              <SearchableSelect
                options={[
                  { value: '', label: 'All Modules' },
                  ...STATUS_MODULES.map((m) => ({ value: m.key, label: m.label })),
                ]}
                value={selectedModule}
                onChange={(val) => {
                  setSelectedModule(val);
                  setPage(1);
                }}
                placeholder="Select Module..."
              />
            </div>
            {isSuperAdmin && (
              <div style={{ minWidth: 220 }}>
                <SearchableSelect
                  options={[
                    { value: 'ALL', label: 'Scope: Global + All Tenants' },
                    { value: 'GLOBAL', label: 'Scope: Global Defaults Only' },
                    { value: 'TENANT', label: `Scope: ${activeInstitution?.name || 'Selected Tenant'}` },
                  ]}
                  value={scopeFilter}
                  onChange={(val) => {
                    setScopeFilter(val);
                    setPage(1);
                  }}
                />
              </div>
            )}
          </>
        }
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Module</th>
              <th>Scope</th>
              <th>Code</th>
              <th>Label Preview</th>
              <th>Order</th>
              <th>State</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="erp-empty-cell">No statuses defined for this filter.</td>
              </tr>
            ) : (
              paginatedRows.map((row) => {
                const canEdit = isSuperAdmin || row.tenant_id === activeTenantId;
                return (
                  <tr key={row.id} style={{ opacity: row.is_active ? 1 : 0.6 }}>
                    <td><strong>{row.module_key}</strong></td>
                    <td>
                      {row.tenant_id === 'GLOBAL' ? (
                        <span className="erp-status-pill pill-slate">Global Default</span>
                      ) : (
                        <span className="erp-status-pill pill-purple">{row.tenant_id} Custom</span>
                      )}
                    </td>
                    <td><code>{row.status_code}</code></td>
                    <td>
                      <StatusBadge
                        tenantId={row.tenant_id}
                        moduleKey={row.module_key}
                        statusCode={row.status_code}
                        customLabel={row.label}
                      />
                    </td>
                    <td>{row.sort_order}</td>
                    <td>
                      <span className={`erp-status-pill ${row.is_active ? 'pill-green' : 'pill-red'}`}>
                        {row.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div className="erp-actions-group">
                        {canEditStatus && (
                          <button
                            type="button"
                            className="erp-btn-icon btn-edit"
                            disabled={!canEdit}
                            title="Edit Status"
                            onClick={() => openEdit(row)}
                          >
                            <Edit3 size={14} />
                          </button>
                        )}
                        {canDeleteStatus && (
                          <button
                            type="button"
                            className={`erp-btn-icon ${row.is_active ? 'btn-delete' : 'btn-edit'}`}
                            disabled={!canEdit}
                            title={row.is_active ? 'Deactivate' : 'Activate'}
                            onClick={() => toggleActive(row)}
                          >
                            <Power size={14} />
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

      <Pagination
        currentPage={safePage}
        totalItems={filteredStatuses.length}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
