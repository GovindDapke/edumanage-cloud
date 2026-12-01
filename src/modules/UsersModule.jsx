import React, { useMemo, useState } from 'react';
import { ArrowLeft, Download, Edit3, Power, Save, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PERMISSION_ACTIONS, PERMISSION_MODULES } from '../data/rbacConfig';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { showSuccess, showToast } from '../utils/swal';

export default function UsersModule() {
  const { activeTenantId, activeInstitution, users, setUsers, roles, programs, divisions, getStatusOptions } = useApp();

  const roleOptions = useMemo(
    () =>
      roles
        .filter((r) => (r.tenant_id === 'GLOBAL' || r.tenant_id === activeTenantId) && r.is_active)
        .map((r) => ({ value: r.code, label: r.name, sublabel: r.code })),
    [roles, activeTenantId]
  );

  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'FORM'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'TEACHER',
    designation: '',
    status_code: 'ACTIVE',
    is_active: true,
    assigned_division_ids: [],
    permission_overrides: {},
  });

  const statusOptions = getStatusOptions(activeTenantId, 'USER', false);
  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantDivisions = divisions.filter((d) => d.tenant_id === activeTenantId && d.is_active);

  const tenantUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => u.tenant_id === activeTenantId)
      .filter((u) => {
        const matchQ =
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.designation.toLowerCase().includes(q);
        const matchStatus = !statusFilter || u.status_code === statusFilter;
        const matchRole = !roleFilter || u.role === roleFilter;
        return matchQ && matchStatus && matchRole;
      });
  }, [users, activeTenantId, search, statusFilter, roleFilter]);

  const { rows: paginatedRows, safePage } = paginateItems(tenantUsers, page, pageSize);

  const getRoleBasePermissions = (roleCode, tenantId) => {
    const baseRole = roles.find(
      (r) => r.code === roleCode && (r.tenant_id === 'GLOBAL' || r.tenant_id === tenantId)
    );
    const result = {};
    PERMISSION_MODULES.forEach((m) => {
      result[m.key] = {
        ...(baseRole?.permissions?.[m.key] || { view: false, create: false, edit: false, delete: false }),
      };
    });
    return result;
  };

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      email: '',
      phone: '',
      role: 'TEACHER',
      designation: '',
      status_code: statusOptions[0]?.value || 'ACTIVE',
      is_active: true,
      assigned_division_ids: [],
      permission_overrides: getRoleBasePermissions('TEACHER', activeTenantId),
    });
    setViewMode('FORM');
  };

  const openEdit = (u) => {
    const base = getRoleBasePermissions(u.role, u.tenant_id);
    const merged = {};
    PERMISSION_MODULES.forEach((m) => {
      merged[m.key] = { ...base[m.key], ...(u.permission_overrides?.[m.key] || {}) };
    });
    setEditing(u);
    setForm({
      ...u,
      assigned_division_ids: u.assigned_division_ids || [],
      permission_overrides: merged,
    });
    setViewMode('FORM');
  };

  const handleSave = (e) => {
    e.preventDefault();
    const isActive = form.status_code !== 'INACTIVE';
    const assignedProgIds = Array.from(
      new Set(
        tenantDivisions
          .filter((d) => (form.assigned_division_ids || []).includes(d.id))
          .map((d) => d.program_id)
      )
    );
    const payload = { ...form, is_active: isActive, assigned_program_ids: assignedProgIds };

    if (editing) {
      setUsers((prev) =>
        prev.map((u) => (u.id === editing.id ? { ...u, ...payload } : u))
      );
      showSuccess('User & Permissions Updated', `${form.name} saved.`);
    } else {
      setUsers((prev) => [
        { ...payload, id: `USR-${Date.now()}`, tenant_id: activeTenantId },
        ...prev,
      ]);
      showSuccess('User Created', `${form.name} added to this tenant.`);
    }
    setViewMode('LIST');
  };

  const toggleActive = (u) => {
    const nextActive = !u.is_active;
    setUsers((prev) =>
      prev.map((item) =>
        item.id === u.id
          ? { ...item, is_active: nextActive, status_code: nextActive ? 'ACTIVE' : 'INACTIVE' }
          : item
      )
    );
    showToast(`${u.name} ${nextActive ? 'Activated' : 'Deactivated'}`);
  };

  const toggleUserPerm = (modKey, act) => {
    const curr = form.permission_overrides?.[modKey] || { view: false, create: false, edit: false, delete: false };
    const nextVal = !curr[act];
    const nextMod = { ...curr, [act]: nextVal };
    if (act !== 'view' && nextVal) nextMod.view = true;
    if (act === 'view' && !nextVal) {
      nextMod.create = false;
      nextMod.edit = false;
      nextMod.delete = false;
    }
    setForm((prev) => ({
      ...prev,
      permission_overrides: { ...(prev.permission_overrides || {}), [modKey]: nextMod },
    }));
  };

  // FULL-PAGE FORM VIEW (Account Details + Assigned Classes + Per-User Permission Matrix)
  if (viewMode === 'FORM') {
    return (
      <div>
        <div className="erp-card">
          <div className="erp-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
                <ArrowLeft size={14} /> Back to Users
              </button>
              <h2 className="erp-card-title">
                {editing ? `Edit User & Permissions — ${editing.name}` : 'Create User & Permissions'}
              </h2>
            </div>
            <button type="submit" form="user-full-form" className="erp-btn-primary">
              <Save size={15} /> Save User &amp; Permissions
            </button>
          </div>

          <form id="user-full-form" onSubmit={handleSave}>
            <div className="erp-form-grid" style={{ marginBottom: 22 }}>
              <div className="erp-form-group">
                <label className="erp-form-label">Full Name *</label>
                <input className="erp-form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Role (Master Table) *</label>
                <SearchableSelect
                  options={roleOptions}
                  value={form.role}
                  onChange={(val) =>
                    setForm({
                      ...form,
                      role: val,
                      permission_overrides: getRoleBasePermissions(val, activeTenantId),
                    })
                  }
                />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Email *</label>
                <input type="email" className="erp-form-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Phone</label>
                <input className="erp-form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Designation</label>
                <input className="erp-form-input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
              </div>
              <div className="erp-form-group">
                <label className="erp-form-label">Status (Master Table)</label>
                <SearchableSelect options={statusOptions} value={form.status_code} onChange={(val) => setForm({ ...form, status_code: val })} />
              </div>
            </div>

            <div style={{ marginBottom: 22, padding: 16, background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 10 }}>
                Assigned {activeInstitution?.program_label || 'Classes'} &amp; {activeInstitution?.division_label || 'Sections'} (Optional Scope — leave unchecked for All)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {tenantDivisions.map((div) => {
                  const prog = tenantPrograms.find((p) => p.id === div.program_id);
                  const checked = (form.assigned_division_ids || []).includes(div.id);
                  return (
                    <label
                      key={div.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        borderRadius: 8,
                        border: `1px solid ${checked ? '#0284c7' : '#cbd5e1'}`,
                        background: checked ? '#e0f2fe' : '#ffffff',
                        fontSize: 12.5,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const prevIds = form.assigned_division_ids || [];
                          const nextIds = prevIds.includes(div.id) ? prevIds.filter((id) => id !== div.id) : [...prevIds, div.id];
                          setForm({ ...form, assigned_division_ids: nextIds });
                        }}
                      />
                      <span><strong>{prog?.name}</strong> — {div.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <h3 style={{ fontSize: 14.5, fontWeight: 700, margin: '0 0 10px' }}>
              Per-User Module Permissions (e.g., Grant or Deny Student Registration per Teacher)
            </h3>
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Module</th>
                    {PERMISSION_ACTIONS.map((act) => (
                      <th key={act} style={{ textAlign: 'center', textTransform: 'capitalize' }}>{act}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_MODULES.map((mod) => (
                    <tr key={mod.key}>
                      <td><strong>{mod.label}</strong></td>
                      {PERMISSION_ACTIONS.map((act) => (
                        <td key={act} style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            style={{ width: 16, height: 16, accentColor: '#0284c7', cursor: 'pointer' }}
                            checked={Boolean(form.permission_overrides?.[mod.key]?.[act])}
                            onChange={() => toggleUserPerm(mod.key, act)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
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
            <Users size={18} color="#0284c7" />
            Users, Teacher Class Assignment &amp; Per-User Permissions
          </h2>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
            Click Add User or Edit to open the full-page User &amp; Permission setup.
          </div>
        </div>
        <button
          type="button"
          className="erp-btn-secondary erp-btn-sm"
          onClick={() => {
            exportToExcel({
              fileName: 'users_staff_directory',
              sheetName: 'Users',
              columns: [
                { header: 'Name', key: 'name' },
                { header: 'Designation', key: 'designation' },
                { header: 'Role', key: 'role' },
                { header: 'Email', key: 'email' },
                { header: 'Phone', key: 'phone' },
                { header: 'Status', key: 'status_code' },
              ],
              rows: tenantUsers,
            });
            showSuccess('Users Exported');
          }}
        >
          <Download size={14} /> Export Excel
        </button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search name, email, designation..."
        statusOptions={statusOptions}
        statusValue={statusFilter}
        onStatusChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        extraFilters={
          <div style={{ minWidth: 170 }}>
            <SearchableSelect
              options={[{ value: '', label: 'All Roles' }, ...roleOptions]}
              value={roleFilter}
              onChange={(val) => {
                setRoleFilter(val);
                setPage(1);
              }}
            />
          </div>
        }
        actionLabel="Add Staff Member"
        onAction={openAdd}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Designation</th>
              <th>Role</th>
              <th>Email</th>
              <th>Scope</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="erp-empty-cell">No users found for this institution.</td>
              </tr>
            ) : (
              paginatedRows.map((u) => {
                const overrideCount = Object.keys(u.permission_overrides || {}).length;
                const regAllowed = u.permission_overrides?.students?.create;
                return (
                  <tr key={u.id} style={{ opacity: u.is_active ? 1 : 0.6 }}>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.designation}</td>
                    <td><span className="erp-status-pill pill-blue">{u.role}</span></td>
                    <td>{u.email}</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {u.assigned_division_ids?.length ? (
                          <span className="erp-status-pill pill-teal">
                            {u.assigned_division_ids.length} Section(s)
                          </span>
                        ) : (
                          <span style={{ fontSize: 12, color: '#64748b' }}>All</span>
                        )}
                        {overrideCount > 0 && u.role === 'TEACHER' && (
                          <span className={`erp-status-pill ${regAllowed ? 'pill-green' : 'pill-amber'}`}>
                            {regAllowed ? 'Reg: Yes' : 'Reg: No'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td><StatusBadge moduleKey="USER" statusCode={u.status_code} /></td>
                    <td>
                      <div className="erp-actions-group">
                        <button type="button" className="erp-btn-icon btn-edit" title="Edit User & Permissions" onClick={() => openEdit(u)}>
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className={`erp-btn-icon ${u.is_active ? 'btn-delete' : 'btn-edit'}`}
                          onClick={() => toggleActive(u)}
                        >
                          <Power size={14} />
                        </button>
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
        totalItems={tenantUsers.length}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
