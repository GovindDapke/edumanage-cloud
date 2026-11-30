import React from 'react';
import { useApp } from '../../context/AppContext';

const COLOR_MAP = {
  green: 'pill-green',
  blue: 'pill-blue',
  amber: 'pill-amber',
  red: 'pill-red',
  purple: 'pill-purple',
  teal: 'pill-teal',
  slate: 'pill-slate',
}; 

export default function StatusBadge({ moduleKey, statusCode, tenantId, customLabel }) {
  const { getStatusMeta, activeTenantId } = useApp();
  const effectiveTenant = tenantId || activeTenantId;
  const meta = getStatusMeta(effectiveTenant, moduleKey, statusCode);
  const pillClass = COLOR_MAP[meta.color] || 'pill-slate';

  return (
    <span className={`erp-status-pill ${pillClass}`} title={`Status Code: ${statusCode}`}>
      {customLabel || meta.label}
    </span>
  );
}
