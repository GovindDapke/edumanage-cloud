import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bus, Download, Edit3, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { showSuccess, showToast } from '../utils/swal';

export default function TransportModule({ selectedChildId }) {
  const {
    currentUser,
    activeTenantId,
    students,
    busRoutes,
    setBusRoutes,
    busAllocations,
    setBusAllocations,
    getStatusOptions,
    hasPermission,
  } = useApp();

  const canManage = hasPermission('transport', 'create') || hasPermission('transport', 'edit');
  const isStudentOrParent = ['STUDENT', 'PARENT'].includes(currentUser?.role);
  const [subTab, setSubTab] = useState(isStudentOrParent ? 'allocations' : 'routes');
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'ROUTE_FORM' | 'ALLOC_FORM'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [editingRoute, setEditingRoute] = useState(null);
  const [routeForm, setRouteForm] = useState({});
  const [allocForm, setAllocForm] = useState({});

  const transportStatuses = getStatusOptions(activeTenantId, 'TRANSPORT', true);
  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantRoutes = busRoutes.filter((r) => r.tenant_id === activeTenantId);

  const filteredRoutes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenantRoutes.filter(
      (r) =>
        !q ||
        r.route_name.toLowerCase().includes(q) ||
        r.bus_number.toLowerCase().includes(q) ||
        r.driver_name.toLowerCase().includes(q) ||
        r.stops.toLowerCase().includes(q)
    );
  }, [tenantRoutes, search]);

  const filteredAllocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return busAllocations
      .filter((a) => a.tenant_id === activeTenantId)
      .filter((a) => {
        if (currentUser?.role === 'STUDENT') return a.student_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return a.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        return true;
      })
      .filter((a) => {
        const stuName = tenantStudents.find((s) => s.id === a.student_id)?.full_name || '';
        const routeName = tenantRoutes.find((r) => r.id === a.route_id)?.route_name || '';
        const matchQ =
          !q ||
          stuName.toLowerCase().includes(q) ||
          routeName.toLowerCase().includes(q) ||
          a.pickup_stop.toLowerCase().includes(q);
        const matchStatus = !statusFilter || a.status_code === statusFilter;
        return matchQ && matchStatus;
      });
  }, [busAllocations, activeTenantId, currentUser, selectedChildId, tenantStudents, tenantRoutes, search, statusFilter]);

  const activeList = subTab === 'routes' ? filteredRoutes : filteredAllocations;
  const { rows: paginatedRows, safePage } = paginateItems(activeList, page, pageSize);

  const openAddRoute = () => {
    setEditingRoute(null);
    setRouteForm({ route_code: '', route_name: '', bus_number: '', driver_name: '', driver_phone: '', stops: '', capacity: 40, monthly_fee: 1800, is_active: true });
    setViewMode('ROUTE_FORM');
  };

  const openEditRoute = (r) => {
    setEditingRoute(r);
    setRouteForm({ ...r });
    setViewMode('ROUTE_FORM');
  };

  const saveRoute = (e) => {
    e.preventDefault();
    if (editingRoute) {
      setBusRoutes((prev) => prev.map((r) => (r.id === editingRoute.id ? { ...r, ...routeForm } : r)));
      showSuccess('Bus Route Updated');
    } else {
      setBusRoutes((prev) => [{ ...routeForm, id: `BUS-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      showSuccess('Bus Route Created');
    }
    setViewMode('LIST');
  };

  const openAddAllocation = () => {
    setAllocForm({
      student_id: tenantStudents[0]?.id || '',
      route_id: tenantRoutes[0]?.id || '',
      pickup_stop: '',
      pickup_time: '07:45 AM',
      status_code: transportStatuses[0]?.value || 'ACTIVE_PASS',
    });
    setViewMode('ALLOC_FORM');
  };

  const saveAllocation = (e) => {
    e.preventDefault();
    setBusAllocations((prev) => [{ ...allocForm, id: `BA-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
    showSuccess('Student Bus Pass Assigned');
    setViewMode('LIST');
  };

  const updatePassStatus = (id, statusCode) => {
    setBusAllocations((prev) => prev.map((a) => (a.id === id ? { ...a, status_code: statusCode } : a)));
    showToast('Bus pass status updated');
  };

  if (viewMode === 'ROUTE_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Routes
            </button>
            <h2 className="erp-card-title">{editingRoute ? `Edit Bus Route — ${editingRoute.route_name}` : 'Add Bus Route'}</h2>
          </div>
          <button type="submit" form="route-form" className="erp-btn-primary">
            <Save size={15} /> Save Route
          </button>
        </div>

        <form id="route-form" onSubmit={saveRoute} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Route Code *</label><input className="erp-form-input" required value={routeForm.route_code || ''} onChange={(e) => setRouteForm({ ...routeForm, route_code: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Route Name *</label><input className="erp-form-input" required value={routeForm.route_name || ''} onChange={(e) => setRouteForm({ ...routeForm, route_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Bus Registration No *</label><input className="erp-form-input" required value={routeForm.bus_number || ''} onChange={(e) => setRouteForm({ ...routeForm, bus_number: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Driver Name *</label><input className="erp-form-input" required value={routeForm.driver_name || ''} onChange={(e) => setRouteForm({ ...routeForm, driver_name: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Driver Phone</label><input className="erp-form-input" value={routeForm.driver_phone || ''} onChange={(e) => setRouteForm({ ...routeForm, driver_phone: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Monthly Bus Fee (₹)</label><input type="number" className="erp-form-input" value={routeForm.monthly_fee || 1800} onChange={(e) => setRouteForm({ ...routeForm, monthly_fee: Number(e.target.value) })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Stops Covered *</label><input className="erp-form-input" required value={routeForm.stops || ''} onChange={(e) => setRouteForm({ ...routeForm, stops: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  if (viewMode === 'ALLOC_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Bus Passes
            </button>
            <h2 className="erp-card-title">Assign Student Bus Pass</h2>
          </div>
          <button type="submit" form="alloc-form" className="erp-btn-primary">
            <Save size={15} /> Assign Bus Pass
          </button>
        </div>

        <form id="alloc-form" onSubmit={saveAllocation} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={allocForm.student_id || ''} onChange={(val) => setAllocForm({ ...allocForm, student_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Bus Route *</label><SearchableSelect options={tenantRoutes.map((r) => ({ value: r.id, label: r.route_name, sublabel: r.bus_number }))} value={allocForm.route_id || ''} onChange={(val) => setAllocForm({ ...allocForm, route_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Pickup Stop *</label><input className="erp-form-input" required value={allocForm.pickup_stop || ''} onChange={(e) => setAllocForm({ ...allocForm, pickup_stop: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Pickup Time</label><input className="erp-form-input" value={allocForm.pickup_time || ''} onChange={(e) => setAllocForm({ ...allocForm, pickup_time: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Pass Status (Master)</label><SearchableSelect options={transportStatuses} value={allocForm.status_code || ''} onChange={(val) => setAllocForm({ ...allocForm, status_code: val })} /></div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bus size={18} color="#0284c7" />
          Student Bus &amp; Transport Management
        </h2>
        <button
          type="button"
          className="erp-btn-secondary erp-btn-sm"
          onClick={() => {
            if (subTab === 'routes') {
              exportToExcel({
                fileName: 'bus_routes',
                sheetName: 'Routes',
                columns: [
                  { header: 'Code', key: 'route_code' },
                  { header: 'Route Name', key: 'route_name' },
                  { header: 'Bus No', key: 'bus_number' },
                  { header: 'Driver', key: 'driver_name' },
                  { header: 'Stops', key: 'stops' },
                  { header: 'Monthly Fee', key: 'monthly_fee' },
                ],
                rows: filteredRoutes,
              });
            } else {
              exportToExcel({
                fileName: 'bus_allocations',
                sheetName: 'Bus Passes',
                columns: [
                  { header: 'Student', get: (r) => tenantStudents.find((s) => s.id === r.student_id)?.full_name || r.student_id },
                  { header: 'Route', get: (r) => tenantRoutes.find((rt) => rt.id === r.route_id)?.route_name || r.route_id },
                  { header: 'Pickup Stop', key: 'pickup_stop' },
                  { header: 'Time', key: 'pickup_time' },
                  { header: 'Status', key: 'status_code' },
                ],
                rows: filteredAllocations,
              });
            }
            showSuccess('Transport Data Exported');
          }}
        >
          <Download size={14} /> Export Excel
        </button>
      </div>

      <div className="erp-tabs">
        <button type="button" className={`erp-tab-btn ${subTab === 'routes' ? 'active' : ''}`} onClick={() => { setSubTab('routes'); setPage(1); setSearch(''); }}>
          Bus Routes &amp; Vehicles ({tenantRoutes.length})
        </button>
        <button type="button" className={`erp-tab-btn ${subTab === 'allocations' ? 'active' : ''}`} onClick={() => { setSubTab('allocations'); setPage(1); setSearch(''); }}>
          Student Bus Passes ({filteredAllocations.length})
        </button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={subTab === 'routes' ? 'Search route, bus number, driver, stop...' : 'Search student, route, pickup stop...'}
        statusOptions={subTab === 'allocations' ? transportStatuses : []}
        statusValue={statusFilter}
        onStatusChange={subTab === 'allocations' ? (val) => { setStatusFilter(val); setPage(1); } : undefined}
        actionLabel={canManage ? (subTab === 'routes' ? 'Add Bus Route' : 'Assign Bus Pass') : ''}
        onAction={canManage ? (subTab === 'routes' ? openAddRoute : openAddAllocation) : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'routes' ? (
              <tr>
                <th>Code</th>
                <th>Route Name</th>
                <th>Bus No</th>
                <th>Driver</th>
                <th>Stops</th>
                <th>Fee</th>
                {canManage && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            ) : (
              <tr>
                <th>Student</th>
                <th>Route</th>
                <th>Bus No</th>
                <th>Stop</th>
                <th>Time</th>
                <th>Status</th>
                {canManage && <th style={{ textAlign: 'right' }}>Update</th>}
              </tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={7} className="erp-empty-cell">No transport records found.</td></tr>
            ) : subTab === 'routes' ? (
              paginatedRows.map((r) => (
                <tr key={r.id}>
                  <td><code style={{ color: '#0284c7', fontWeight: 700 }}>{r.route_code}</code></td>
                  <td><strong>{r.route_name}</strong></td>
                  <td>{r.bus_number}</td>
                  <td>{r.driver_name}</td>
                  <td>{r.stops}</td>
                  <td style={{ color: '#059669', fontWeight: 600 }}>₹{r.monthly_fee}/mo</td>
                  {canManage && (
                    <td>
                      <div className="erp-actions-group">
                        <button type="button" className="erp-btn-icon btn-edit" onClick={() => openEditRoute(r)}>
                          <Edit3 size={14} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              paginatedRows.map((a) => {
                const stu = tenantStudents.find((s) => s.id === a.student_id);
                const route = tenantRoutes.find((r) => r.id === a.route_id);
                return (
                  <tr key={a.id}>
                    <td><strong>{stu?.full_name || a.student_id}</strong></td>
                    <td>{route?.route_name || a.route_id}</td>
                    <td>{route?.bus_number || '-'}</td>
                    <td>{a.pickup_stop}</td>
                    <td>{a.pickup_time}</td>
                    <td><StatusBadge moduleKey="TRANSPORT" statusCode={a.status_code} /></td>
                    {canManage && (
                      <td style={{ textAlign: 'right', minWidth: 180 }}>
                        <SearchableSelect options={transportStatuses} value={a.status_code} onChange={(val) => updatePassStatus(a.id, val)} />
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
