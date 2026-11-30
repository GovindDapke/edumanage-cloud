import React from 'react';
import { Plus, Search } from 'lucide-react';
import SearchableSelect from './SearchableSelect';

export default function DataToolbar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  statusOptions = [],
  statusValue = '',
  onStatusChange,
  statusPlaceholder = 'All Statuses',
  extraFilters = null,
  actionLabel = '',
  onAction = null,
  rightSlot = null,
}) {
  return (
    <div className="erp-topbar">
      <div className="erp-topbar-filters">
        {onSearchChange && (
          <div className="erp-search-box">
            <Search size={15} />
            <input
              type="text"
              className="erp-search-input"
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                style={{ border: 'none', background: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0 }}
              >
                ✕
              </button>
            )}
          </div>
        )}

        {onStatusChange && (
          <div style={{ minWidth: 190 }}>
            <SearchableSelect
              options={[{ value: '', label: statusPlaceholder }, ...statusOptions]}
              value={statusValue}
              onChange={onStatusChange}
              placeholder={statusPlaceholder}
            />
          </div>
        )}

        {extraFilters}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {rightSlot}
        {actionLabel && onAction && (
          <button type="button" className="erp-btn-primary" onClick={onAction}>
            <Plus size={15} />
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
