import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Building2, Crown, Download, Edit3, Eye, Power, Save, Settings2, ShieldCheck, Sliders } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_MODULES } from '../data/seedData';
import { BarChartCard, DonutChartCard } from '../components/common/DashboardCharts';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { confirmAction, showSuccess, showToast } from '../utils/swal';

const EMPTY_INSTITUTION = {
  name: '',
  code: '',
  institution_type: 'SCHOOL',
  city: '',
  state: '',
  email: '',
  phone: '',
  plan: 'PRO',
  max_students: 1000,
  status_code: 'ACTIVE',
  is_active: true,
};

export default function SuperAdminModule({ mode = 'institutions', onNavigateTab }) {
  const {
    institutions,
    setInstitutions,
    students,
    users,
    fees,
    getStatusOptions,
    setSuperAdminSelectedTenantId,
  } = useApp();

  const [viewMode, setViewMode] = useState('LIST');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setViewMode('LIST');
    setPage(1);
  }, [mode]);

  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_INSTITUTION);
  const [moduleInstId, setModuleInstId] = useState(null);

  const statusOptions = getStatusOptions('GLOBAL', 'INSTITUTION', false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return institutions
      .filter((inst) => {
        if (mode === 'schools') return inst.institution_type === 'SCHOOL';
        if (mode === 'colleges') return inst.institution_type === 'COLLEGE';
        if (mode === 'blocked') return !inst.is_active || inst.status_code === 'SUSPENDED';
        return true;
      })
      .filter((inst) => {
        const matchesSearch =
          !q ||
          inst.name.toLowerCase().includes(q) ||
          inst.code.toLowerCase().includes(q) ||
          inst.city.toLowerCase().includes(q) ||
          inst.id.toLowerCase().includes(q);
        const matchesStatus = !statusFilter || inst.status_code === statusFilter;
        return matchesSearch && matchesStatus;
      });
  }, [institutions, mode, search, statusFilter]);

  const { rows: paginatedRows, safePage } = paginateItems(filtered, page, pageSize);

  const activeCount = institutions.filter((i) => i.is_active).length;
  const deactivatedCount = institutions.filter((i) => !i.is_active).length;
  const schoolCount = institutions.filter((i) => i.institution_type === 'SCHOOL').length;
  const collegeCount = institutions.filter((i) => i.institution_type === 'COLLEGE').length;
  const totalRevenue = fees.reduce((acc, f) => acc + Number(f.paid_amount || 0), 0);
  const totalDueAll = fees.reduce((acc, f) => acc + Math.max(0, Number(f.amount || 0) - Number(f.paid_amount || 0)), 0);

  const tenantRevenueChartData = institutions.map((inst) => {
    const instFees = fees.filter((f) => f.tenant_id === inst.id);
    const paid = instFees.reduce((acc, f) => acc + Number(f.paid_amount || 0), 0);
    const due = instFees.reduce((acc, f) => acc + Math.max(0, Number(f.amount || 0) - Number(f.paid_amount || 0)), 0);
    return {
      label: inst.code || inst.name,
      primary: paid,
      secondary: due,
    };
  });

  const activeSchools = institutions.filter((i) => i.is_active && i.institution_type === 'SCHOOL').length;
  const activeColleges = institutions.filter((i) => i.is_active && i.institution_type === 'COLLEGE').length;

  const openCreate = () => {
    setEditingId(null);
    setFormData({
      ...EMPTY_INSTITUTION,
      institution_type: mode === 'colleges' ? 'COLLEGE' : 'SCHOOL',
    });
    setViewMode('FORM');
  };

  const openEdit = (inst) => {
    setEditingId(inst.id);
    setFormData({ ...inst });
    setViewMode('FORM');
  };

  const openModulesPage = (inst) => {
    setModuleInstId(inst.id);
    setViewMode('MODULES');
  };

  const handleSave = (e) => {
    e.preventDefault();
    const isSchool = formData.institution_type === 'SCHOOL';
    const derivedActive = formData.status_code !== 'SUSPENDED';

    if (editingId) {
      setInstitutions((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                ...formData,
                is_active: derivedActive,
                program_label: isSchool ? 'Class' : 'Course',
                division_label: isSchool ? 'Section' : 'Semester',
              }
            : item
        )
      );
      showSuccess('Institution Updated', `${formData.name} saved.`);
    } else {
      const newId = `TENANT_${formData.code.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || Date.now()}`;
      setInstitutions((prev) => [
        {
          ...formData,
          id: newId,
          is_active: derivedActive,
          program_label: isSchool ? 'Class' : 'Course',
          division_label: isSchool ? 'Section' : 'Semester',
          enabled_modules: ALL_MODULES.map((m) => m.key),
          created_at: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
      showSuccess('Institution Created', `${formData.name} onboarded (${newId}).`);
    }
    setViewMode('LIST');
  };

  const toggleInstitutionActive = async (inst) => {
    const willActivate = !inst.is_active;
    const ok = await confirmAction({
      title: willActivate ? `Activate ${inst.name}?` : `Block ${inst.name}?`,
      text: willActivate
        ? 'Users from this institution will regain login access and visibility.'
        : 'Once blocked, all users of this institution cannot sign in and stay hidden from active views.',
      confirmButtonText: willActivate ? 'Yes, Activate' : 'Yes, Block',
      confirmButtonColor: willActivate ? '#10b981' : '#ef4444',
    });
    if (!ok) return;

    setInstitutions((prev) =>
      prev.map((i) =>
        i.id === inst.id
          ? { ...i, is_active: willActivate, status_code: willActivate ? 'ACTIVE' : 'SUSPENDED' }
          : i
      )
    );
    showToast(
      willActivate ? `${inst.name} Activated` : `${inst.name} Blocked`,
      willActivate ? 'success' : 'warning',
      'Super Admin institution status updated'
    );
  };

  const toggleTenantModule = (instId, moduleKey) => {
    setInstitutions((prev) =>
      prev.map((inst) => {
        if (inst.id !== instId) return inst;
        const exists = inst.enabled_modules.includes(moduleKey);
        const updated = exists
          ? inst.enabled_modules.filter((m) => m !== moduleKey)
          : [...inst.enabled_modules, moduleKey];
        return { ...inst, enabled_modules: updated };
      })
    );
  };

  if (viewMode === 'FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Institutions
            </button>
            <h2 className="erp-card-title">
              {editingId ? `Edit Institution — ${formData.name}` : 'Onboard New School or College'}
            </h2>
          </div>
          <button type="submit" form="inst-full-form" className="erp-btn-primary">
            <Save size={15} /> {editingId ? 'Save Changes' : 'Create Institution'}
          </button>
        </div>

        <form id="inst-full-form" onSubmit={handleSave} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Institution Name *</label><input className="erp-form-input" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Institution Code *</label><input className="erp-form-input" required value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} /></div>
          <div className="erp-form-group">
            <label className="erp-form-label">Institution Type *</label>
            <SearchableSelect options={[{ value: 'SCHOOL', label: 'School (Classes & Sections)' }, { value: 'COLLEGE', label: 'College (Courses & Semesters)' }]} value={formData.institution_type} onChange={(val) => setFormData({ ...formData, institution_type: val })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">SaaS Plan</label>
            <SearchableSelect options={[{ value: 'TRIAL', label: 'Trial' }, { value: 'PRO', label: 'Pro' }, { value: 'ENTERPRISE', label: 'Enterprise' }]} value={formData.plan} onChange={(val) => setFormData({ ...formData, plan: val })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Status</label>
            <SearchableSelect options={statusOptions} value={formData.status_code} onChange={(val) => setFormData({ ...formData, status_code: val })} />
          </div>
          <div className="erp-form-group"><label className="erp-form-label">Max Students</label><input type="number" className="erp-form-input" value={formData.max_students} onChange={(e) => setFormData({ ...formData, max_students: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">City</label><input className="erp-form-input" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">State</label><input className="erp-form-input" value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Official Email *</label><input type="email" className="erp-form-input" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Phone</label><input className="erp-form-input" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'MODULES') {
    const activeModInst = institutions.find((i) => i.id === moduleInstId);
    const toggleLiveLocation = () => {
      setInstitutions((prev) =>
        prev.map((i) =>
          i.id === activeModInst.id ? { ...i, live_location_enabled: !(i.live_location_enabled !== false) } : i
        )
      );
      showToast('Updated Student Live Location permission');
    };
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Institutions
            </button>
            <h2 className="erp-card-title">Module Access Controller — {activeModInst?.name}</h2>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={activeModInst?.live_location_enabled !== false ? 'erp-btn-primary erp-btn-sm' : 'erp-btn-secondary erp-btn-sm'}
              onClick={toggleLiveLocation}
            >
              School-Hours Live Location: {activeModInst?.live_location_enabled !== false ? 'ENABLED' : 'DISABLED'}
            </button>
            <span className="kpi-live-pill">
              {activeModInst?.enabled_modules.length} / {ALL_MODULES.length} Enabled
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          {ALL_MODULES.map((mod) => {
            const checked = activeModInst?.enabled_modules.includes(mod.key);
            return (
              <label
                key={mod.key}
                className="erp-switch"
                style={{
                  padding: '12px 14px',
                  border: `1px solid ${checked ? '#0284c7' : '#e2e8f0'}`,
                  borderRadius: 10,
                  background: checked ? '#f0f9ff' : '#f8fafc',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>{mod.label}</span>
                <input
                  type="checkbox"
                  style={{ width: 16, height: 16, accentColor: '#0284c7' }}
                  checked={Boolean(checked)}
                  onChange={() => toggleTenantModule(activeModInst.id, mod.key)}
                />
              </label>
            );
          })}
        </div>
      </div>
    );
  }

  // CLEAN EXECUTIVE SAAS DASHBOARD (No cramped CRUD dump!)
  if (mode === 'super_dashboard') {
    return (
      <div className="modern-dashboard-layout">
        <div className="dashboard-kpi-section">
          <div className="kpi-section-header">
            <div>
              <div className="kpi-heading">Super Admin SaaS Overview</div>
              <div className="kpi-subheading">Platform-wide institution health, enrollments &amp; billing</div>
            </div>
            <span className="kpi-live-pill">
              <span className="live-pulsing-dot" />
              Platform Live
            </span>
          </div>

          <div className="modern-kpi-grid">
            <div className="modern-kpi-card" onClick={() => onNavigateTab('super_institutions')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Total Institutions</span>
                <span className="kpi-trend-pill neutral">Cloud</span>
              </div>
              <div className="kpi-value-text">{institutions.length}</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">{schoolCount} Schools • {collegeCount} Colleges</span>
              </div>
            </div>

            <div className="modern-kpi-card" onClick={() => onNavigateTab('super_institutions')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Active Institutions</span>
                <span className="kpi-trend-pill positive">Online</span>
              </div>
              <div className="kpi-value-text" style={{ color: '#059669' }}>{activeCount}</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">Live &amp; accessible</span>
              </div>
            </div>

            <div className="modern-kpi-card" onClick={() => onNavigateTab('super_blocked')}>
              <div className="kpi-card-top">
                <span className="kpi-title-text">Blocked</span>
                <span className="kpi-trend-pill warning">Restricted</span>
              </div>
              <div className="kpi-value-text" style={{ color: '#ef4444' }}>{deactivatedCount}</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">Login access disabled</span>
              </div>
            </div>

            <div className="modern-kpi-card">
              <div className="kpi-card-top">
                <span className="kpi-title-text">Platform Fee Volume</span>
                <span className="kpi-trend-pill positive">{students.length} Students</span>
              </div>
              <div className="kpi-value-text">₹{totalRevenue.toLocaleString('en-IN')}</div>
              <div className="kpi-card-bottom">
                <span className="kpi-bottom-desc">{users.length} active portal accounts</span>
              </div>
            </div>
          </div>
        </div>

        <div className="dash-charts-grid">
          <BarChartCard
            title="Fee Volume & Pending Dues Across Tenants"
            subtitle="Collected vs pending fees grouped by institution code"
            badge={`₹${(totalRevenue + totalDueAll).toLocaleString('en-IN')} Total`}
            data={tenantRevenueChartData}
            primaryColor="#0284c7"
            secondaryColor="#f59e0b"
            primaryLegend="Collected (₹)"
            secondaryLegend="Pending Due (₹)"
            valuePrefix="₹"
          />
          <DonutChartCard
            title="Cloud Tenants by Type & Status"
            subtitle={`${institutions.length} onboarded schools & colleges`}
            centerValue={`${activeCount}/${institutions.length}`}
            centerLabel="Online"
            segments={[
              { label: 'Active Schools', value: activeSchools, color: '#0284c7' },
              { label: 'Active Colleges', value: activeColleges, color: '#10b981' },
              { label: 'Blocked', value: deactivatedCount, color: '#ef4444' },
            ]}
          />
        </div>

        <div className="erp-card" style={{ marginBottom: 0 }}>
          <div className="erp-card-header">
            <h2 className="erp-card-title">Institution Capacity &amp; Subscription Snapshot</h2>
            <button type="button" className="erp-btn-primary" onClick={() => onNavigateTab('super_institutions')}>
              <Building2 size={15} /> Manage Institutions
            </button>
          </div>
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Institution</th>
                  <th>Type</th>
                  <th>Plan</th>
                  <th>Students</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Inspect</th>
                </tr>
              </thead>
              <tbody>
                {institutions.map((inst) => {
                  const count = students.filter((s) => s.tenant_id === inst.id).length;
                  return (
                    <tr key={inst.id}>
                      <td><strong>{inst.name}</strong></td>
                      <td>{inst.institution_type}</td>
                      <td>{inst.plan}</td>
                      <td>{count} / {inst.max_students}</td>
                      <td><StatusBadge tenantId="GLOBAL" moduleKey="INSTITUTION" statusCode={inst.status_code} /></td>
                      <td>
                        <div className="erp-actions-group">
                          <button
                            type="button"
                            className="erp-btn-icon btn-view"
                            title="Open Tenant Dashboard"
                            onClick={() => {
                              setSuperAdminSelectedTenantId(inst.id);
                              onNavigateTab('dashboard');
                            }}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className={inst.is_active ? 'erp-btn-danger erp-btn-sm' : 'erp-btn-primary erp-btn-sm'}
                            onClick={() => toggleInstitutionActive(inst)}
                          >
                            <Power size={13} /> {inst.is_active ? 'Block' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // INSTITUTIONS DIRECTORY TABLE (Clean single-concept columns!)
  const modeTitle =
    mode === 'schools'
      ? 'Schools List & Status Control'
      : mode === 'colleges'
      ? 'Colleges List & Status Control'
      : mode === 'blocked'
      ? 'Blocked Institutions'
      : 'All Institutions Registry';

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Crown size={18} color="#0284c7" />
          {modeTitle}
        </h2>
        <button
          type="button"
          className="erp-btn-secondary erp-btn-sm"
          onClick={() => {
            exportToExcel({
              fileName: `institutions_${mode}`,
              sheetName: 'Institutions',
              columns: [
                { header: 'Code', key: 'code' },
                { header: 'Name', key: 'name' },
                { header: 'Type', key: 'institution_type' },
                { header: 'City', key: 'city' },
                { header: 'State', key: 'state' },
                { header: 'Plan', key: 'plan' },
                { header: 'Max Students', key: 'max_students' },
                { header: 'Status', key: 'status_code' },
              ],
              rows: filtered,
            });
            showSuccess('Institutions Exported');
          }}
        >
          <Download size={14} /> Export Excel
        </button>
      </div>

      <div className="erp-tabs">
        <button type="button" className={`erp-tab-btn ${mode === 'institutions' ? 'active' : ''}`} onClick={() => onNavigateTab && onNavigateTab('super_institutions')}>
          All Institutions ({institutions.length})
        </button>
        <button type="button" className={`erp-tab-btn ${mode === 'schools' ? 'active' : ''}`} onClick={() => onNavigateTab && onNavigateTab('super_schools')}>
          Schools List ({schoolCount})
        </button>
        <button type="button" className={`erp-tab-btn ${mode === 'colleges' ? 'active' : ''}`} onClick={() => onNavigateTab && onNavigateTab('super_colleges')}>
          Colleges List ({collegeCount})
        </button>
        <button type="button" className={`erp-tab-btn ${mode === 'blocked' ? 'active' : ''}`} onClick={() => onNavigateTab && onNavigateTab('super_blocked')}>
          Blocked List ({deactivatedCount})
        </button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search institution, code, city..."
        statusOptions={statusOptions}
        statusValue={statusFilter}
        onStatusChange={(val) => { setStatusFilter(val); setPage(1); }}
        statusPlaceholder="All Statuses"
        actionLabel={mode === 'colleges' ? 'Add College' : mode === 'schools' ? 'Add School' : 'Add Institution'}
        onAction={openCreate}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Institution</th>
              <th>City</th>
              <th>Type</th>
              <th>Plan</th>
              <th>Students</th>
              <th>Modules</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={9} className="erp-empty-cell">No institutions found.</td></tr>
            ) : (
              paginatedRows.map((inst) => {
                const tenantStudents = students.filter((s) => s.tenant_id === inst.id).length;
                return (
                  <tr key={inst.id} style={{ opacity: inst.is_active ? 1 : 0.72 }}>
                    <td><code style={{ fontWeight: 700, color: '#0284c7' }}>{inst.code}</code></td>
                    <td><strong>{inst.name}</strong></td>
                    <td>{inst.city}, {inst.state}</td>
                    <td><span className="erp-status-pill pill-blue">{inst.institution_type}</span></td>
                    <td><strong>{inst.plan}</strong></td>
                    <td><strong>{tenantStudents}</strong> / {inst.max_students}</td>
                    <td>
                      <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => openModulesPage(inst)}>
                        <Settings2 size={13} /> {inst.enabled_modules.length} / {ALL_MODULES.length}
                      </button>
                    </td>
                    <td><StatusBadge tenantId="GLOBAL" moduleKey="INSTITUTION" statusCode={inst.status_code} /></td>
                    <td>
                      <div className="erp-actions-group">
                        <button
                          type="button"
                          className="erp-btn-icon btn-view"
                          title="Inspect Tenant Dashboard"
                          onClick={() => {
                            setSuperAdminSelectedTenantId(inst.id);
                            if (onNavigateTab) onNavigateTab('dashboard');
                          }}
                        >
                          <Eye size={14} />
                        </button>
                        <button type="button" className="erp-btn-icon btn-edit" title="Edit Institution" onClick={() => openEdit(inst)}>
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className={inst.is_active ? 'erp-btn-danger erp-btn-sm' : 'erp-btn-primary erp-btn-sm'}
                          title={inst.is_active ? 'Block Institution' : 'Activate Institution'}
                          onClick={() => toggleInstitutionActive(inst)}
                        >
                          <Power size={13} /> {inst.is_active ? 'Block' : 'Activate'}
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

      <Pagination currentPage={safePage} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
