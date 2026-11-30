import React from 'react';

export function paginateItems(items = [], currentPage = 1, pageSize = 25) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  return {
    rows: items.slice(startIndex, startIndex + pageSize),
    safePage,
    totalPages,
    totalItems,
  };
}

export default function Pagination({
  currentPage = 1,
  pageSize = 25,
  totalItems = 0,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100, 200],
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const getPageNumbers = () => {
    const pages = [];
    const delta = 1;
    for (let i = 1; i <= totalPages; i += 1) {
      if (i === 1 || i === totalPages || (i >= safePage - delta && i <= safePage + delta)) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...');
      }
    }
    return pages;
  };

  return (
    <div className="erp-pagination-bar">
      <div className="erp-pagination-container">
        <div className="erp-pagination-left">
          {onPageSizeChange && (
            <div className="erp-pagesize-wrapper">
              <span>Show</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  onPageSizeChange(Number(e.target.value));
                  onPageChange(1);
                }}
                className="erp-pagesize-select"
              >
                {pageSizeOptions.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
              <span>rows</span>
            </div>
          )}

          <div className="erp-pagination-info">
            Showing <strong>{startItem.toLocaleString()}</strong> to{' '}
            <strong>{endItem.toLocaleString()}</strong> of{' '}
            <strong>{totalItems.toLocaleString()}</strong> items
          </div>
        </div>

        <div className="erp-pagination-controls">
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() => onPageChange(safePage - 1)}
            className="erp-page-btn"
            title="Previous Page"
          >
            ‹
          </button>

          {getPageNumbers().map((p, idx) =>
            p === '...' ? (
              <span key={`ellipsis-${idx}`} className="erp-page-ellipsis">
                ...
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={`erp-page-btn ${p === safePage ? 'is-active' : ''}`}
              >
                {p}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safePage === totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="erp-page-btn"
            title="Next Page"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}
