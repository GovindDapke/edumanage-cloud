import React from 'react';

export default function Modal({ isOpen, onClose, title, subtitle, wide = false, children }) {
  if (!isOpen) return null;

  return (
    <div className="erp-modal-overlay" onClick={onClose}>
      <div
        className={`erp-modal-box ${wide ? 'erp-modal-box-lg' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="erp-modal-header">
          <div>
            <h3 className="erp-modal-title">{title}</h3>
            {subtitle && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{subtitle}</div>
            )}
          </div>
          <button type="button" className="erp-modal-close" onClick={onClose} title="Close">
            ✕
          </button>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
}
