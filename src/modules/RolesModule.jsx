import React, { useMemo, useState } from 'react';
import { ArrowLeft, Edit3, KeyRound, Plus, Power, Save, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildFullPermissions, PERMISSION_ACTIONS, PERMISSION_MODULES } from '../data/rbacConfig';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import { showSuccess, showToast } from '../utils/swal';

export default function RolesModule() {
  const { currentUser, activeTenantId, activeInstitution, roles, setRoles, hasPermission } = useApp();
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';
  const canCreate = hasPermission('master_roles', 'create');
  const canEditRole = hasPermission('master_roles', 'edit');
  const canDeleteRole = hasPermission('master_roles', 'delete');

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM'
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    is_active: true,
    permissions: buildFullPermissions(['view']),
  });

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles
      .filter((r) => r.tenant_id === 'GLOBAL' || r.tenant_id === activeTenantId)
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q)
      );
  }, [roles, activeTenantId, search]);

  const { rows: paginatedRows, safePage } = paginateItems(filteredRoles, page, pageSize);

  const openAdd = () => {
    setEditing(null);
    setForm({
      code: '',
      name: '',
      description: '',
      is_active: true,
      permissions: buildFullPermissions(['view']),
    });
    setViewMode('FORM');
  };

  const openEdit = (r) => {
    const clonedPerms = {};
    PERMISSION_MODULES.forEach((m) => {
      clonedPerms[m.key] = {
        view: Boolean(r.permissions?.[m.key]?.view),
        create: Boolean(r.permissions?.[m.key]?.create),
        edit: Boolean(r.permissions?.[m.key]?.edit),
        delete: Boolean(r.permissions?.[m.key]?.delete),
      };
    });
    setEditing(r);
    setForm({ ...r, permissions: clonedPerms });
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    const cleanCode = form.code.trim().toUpperCase().replace(/\s+/g, '_');
    if (editing) {
      setRoles((prev) =>
        prev.map((r) => (r.id === editing.id ? { ...r, ...form, code: cleanCode } : r))
      );
      showSuccess('Role & Permissions Updated', `${form.name} saved.`);
    } else {
      setRoles((prev) => [
        {
          ...form,
          id: `ROL-${Date.now()}`,
          tenant_id: isSuperAdmin ? 'GLOBAL' : activeTenantId,
          code: cleanCode,
          is_system: false,
        },
        ...prev,
      ]);
      showSuccess('Role Created', `${form.name} added to Roles Master.`);
    }
    setViewMode('LIST');
  };

  const toggleActive = (r) => {
    setRoles((prev) =>
      prev.map((item) => (item.id === r.id ? { ...item, is_active: !item.is_active } : item))
    );
    showToast(`${r.name} ${r.is_active ? 'Deactivated' : 'Activated'}`);
  };

  const toggleMatrixCell = (modKey, action) => {
    const curr = form.permissions?.[modKey] || { view: false, create: false, edit: false, delete: false };
    const nextVal = !curr[action];
    const nextMod = { ...curr, [action]: nextVal };
    if (action !== 'view' && nextVal) nextMod.view = true;
    if (action === 'view' && !nextVal) {
      nextMod.create = false;
      nextMod.edit = false;
      nextMod.delete = false;
    }
    setForm((prev) => ({
      ...prev,
      permissions: { ...(prev.permissions || {}), [modKey]: nextMod },
    }));
  };

  const setAllRowPermissions = (modKey, allow) => {
    setForm((prev) => ({
      ...prev,
      permissions: {
        ...(prev.permissions || {}),
        [modKey]: { view: allow, create: allow, edit: allow, delete: allow },
      },
    }));
  };

  const countEnabledModules = (role) =>
    PERMISSION_MODULES.filter((m) => role.permissions?.[m.key]?.view).length;

  // FULL-PAGE FORM VIEW (No cramped popup)
  if (viewMode === 'FORM') {
    return (
      <div>
        <div className="erp-card">
          <div className="erp-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
                <ArrowLeft size={14} /> Back to Roles
              </button>
              <h2 className="erp-card-title">
                {editing ? `Edit Role & Permissions — ${editing.name}` : 'Create Role & Permissions'}
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="erp-btn-secondary"
                onClick={() => setForm((p) => ({ ...p, permissions: buildFullPermissions(['view', 'create', 'edit', 'delete']) }))}
              >
                Grant All
              </button>
              <button
                type="button"
                className="erp-btn-secondary"
                onClick={() => setForm((p) => ({ ...p, permissions: buildFullPermissions([]) }))}
              >
                Clear All
              </button>
              <button type="submit" form="role-full-form" className="erp-btn-primary">
                <Save size={15} /> Save Role &amp; Permissions
              </button>
            </div>
          </div>

          <form id="role-full-form" onSubmit={handleSave}>
            <div className="erp-form-grid" style={{ marginBottom: 20 }}>
              <div className="erp-form-group">
                <label className="erp-form-label">Role Name *</label>
                <input
                  className="erp-form-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Senior Teacher / Accountant"
                />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Role Code *</label>
                <input
                  className="erp-form-input"
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="e.g., ACCOUNTANT"
                />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Description &amp; Scope</label>
                <input
                  className="erp-form-input"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </div>

            <h3 style={{ fontSize: 14.5, fontWeight: 700, margin: '0 0 10px', color: '#0f172a' }}>
              Module Permission Matrix (Controls Sidebar &amp; Create / Edit / Delete Buttons)
            </h3>

            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Module</th>
                    {PERMISSION_ACTIONS.map((act) => (
                      <th key={act} style={{ textAlign: 'center', textTransform: 'capitalize' }}>
                        {act}
                      </th>
                    ))}
                    <th style={{ textAlign: 'right' }}>Quick Row</th>
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_MODULES.map((mod) => {
                    const rowPerm = form.permissions?.[mod.key] || {};
                    const allChecked = PERMISSION_ACTIONS.every((a) => rowPerm[a]);
                    return (
                      <tr key={mod.key}>
                        <td><strong>{mod.label}</strong></td>
                        {PERMISSION_ACTIONS.map((act) => (
                          <td key={act} style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              style={{ width: 16, height: 16, accentColor: '#0284c7', cursor: 'pointer' }}
                              checked={Boolean(rowPerm[act])}
                              onChange={() => toggleMatrixCell(mod.key, act)}
                            />
                          </td>
                        ))}
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="erp-btn-secondary erp-btn-sm"
                            onClick={() => setAllRowPermissions(mod.key, !allChecked)}
                          >
                            {allChecked ? 'Uncheck Row' : 'Check Row'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <div>
          <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#0284c7" />
            Roles &amp; Permission Matrix — {activeInstitution?.name || 'Platform'}
          </h2>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
            Click Add Role or Edit to open the full-page Permission Matrix.
          </div>
        </div>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search role name, code, description..."
        actionLabel={canCreate ? 'Add Role' : ''}
        onAction={canCreate ? openAdd : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Role</th>
              <th>Scope</th>
              <th>Modules</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="erp-empty-cell">No roles found.</td>
              </tr>
            ) : (
              paginatedRows.map((r) => {
                const canEdit = isSuperAdmin || r.tenant_id === activeTenantId || r.code === 'TEACHER';
                return (
                  <tr key={r.id} style={{ opacity: r.is_active ? 1 : 0.6 }}>
                    <td><code style={{ fontWeight: 700, color: '#0284c7' }}>{r.code}</code></td>
                    <td>
                      <strong>{r.name}</strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{r.description}</div>
                    </td>
                    <td>
                      {r.tenant_id === 'GLOBAL' ? (
                        <span className="erp-status-pill pill-slate">Global Default</span>
                      ) : (
                        <span className="erp-status-pill pill-purple">{r.tenant_id} Custom</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="erp-btn-secondary erp-btn-sm"
                        onClick={() => openEdit(r)}
                      >
                        <KeyRound size={13} />
                        {countEnabledModules(r)} / {PERMISSION_MODULES.length} Modules
                      </button>
                    </td>
                    <td>
                      <span className={`erp-status-pill ${r.is_active ? 'pill-green' : 'pill-red'}`}>
                        {r.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div className="erp-actions-group">
                        {canEditRole && (
                          <button
                            type="button"
                            className="erp-btn-icon btn-edit"
                            disabled={!canEdit}
                            title="Edit Role & Permissions"
                            onClick={() => openEdit(r)}
                          >
                            <Edit3 size={14} />
                          </button>
                        )}
                        {canDeleteRole && (
                          <button
                            type="button"
                            className={`erp-btn-icon ${r.is_active ? 'btn-delete' : 'btn-edit'}`}
                            disabled={!isSuperAdmin && r.tenant_id === 'GLOBAL'}
                            title={r.is_active ? 'Deactivate' : 'Activate'}
                            onClick={() => toggleActive(r)}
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
        totalItems={filteredRoles.length}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
