import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function SearchableSelect({
  options = [],
  value,
  onChange,
  placeholder = '-- Select an option --',
  searchPlaceholder = 'Type to search...',
  disabled = false,
  className = '',
  style = {},
  allowClear = false,
  maxDisplay = 40,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [menuStyle, setMenuStyle] = useState({});

  const instanceId = useRef('sel-' + Math.random().toString(36).substring(2, 9));
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleCloseAll = (e) => {
      if (e.detail?.exceptId !== instanceId.current) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    window.addEventListener('close-all-dropdowns', handleCloseAll);
    return () => window.removeEventListener('close-all-dropdowns', handleCloseAll);
  }, []);

  const normalizedOptions = useMemo(() => {
    if (!Array.isArray(options)) return [];
    return options.map((opt) =>
      typeof opt === 'object' && opt !== null
        ? {
            value: String(opt.value ?? opt.id ?? ''),
            label: String(opt.label ?? opt.name ?? opt.value ?? ''),
            sublabel: opt.sublabel || opt.code || '',
          }
        : { value: String(opt), label: String(opt), sublabel: '' }
    );
  }, [options]);

  const selectedOption = useMemo(() => {
    if (value === undefined || value === null || value === '') return null;
    return normalizedOptions.find((opt) => opt.value === String(value)) || null;
  }, [normalizedOptions, value]);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return normalizedOptions;
    const q = searchTerm.toLowerCase();
    return normalizedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.sublabel.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q)
    );
  }, [normalizedOptions, searchTerm]);

  const displayOptions = useMemo(
    () => filteredOptions.slice(0, maxDisplay),
    [filteredOptions, maxDisplay]
  );

  // Calculate fixed viewport position so dropdown never gets clipped by table/modal overflow
  const updateMenuPosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, 230);
    const estimatedHeight = 290;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight && rect.top > estimatedHeight;

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - menuWidth - 12);
    }

    setMenuStyle({
      position: 'fixed',
      top: openUpward ? 'auto' : `${rect.bottom + 4}px`,
      bottom: openUpward ? `${window.innerHeight - rect.top + 4}px` : 'auto',
      left: `${left}px`,
      width: `${menuWidth}px`,
      zIndex: 999999,
    });
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    updateMenuPosition();

    const handleClickOutside = (e) => {
      const clickedTrigger = containerRef.current && containerRef.current.contains(e.target);
      const clickedMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!clickedTrigger && !clickedMenu) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    const handleReposition = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      updateMenuPosition();
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setHighlightIndex(0);
      setTimeout(() => searchInputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  const handleSelect = (opt) => {
    if (disabled) return;
    onChange(opt.value, opt);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleTriggerClick = (e) => {
    e.stopPropagation();
    if (disabled) return;
    if (!isOpen) {
      window.dispatchEvent(new CustomEvent('close-all-dropdowns', { detail: { exceptId: instanceId.current } }));
      updateMenuPosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('close-all-dropdowns', { detail: { exceptId: instanceId.current } }));
        updateMenuPosition();
        setIsOpen(true);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) => (prev < displayOptions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter' && displayOptions[highlightIndex]) {
      e.preventDefault();
      handleSelect(displayOptions[highlightIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`searchable-select-container ${isOpen ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${className}`}
      style={style}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={triggerRef}
        className={`searchable-select-trigger ${selectedOption ? 'has-value' : 'placeholder'}`}
        onClick={handleTriggerClick}
        tabIndex={disabled ? -1 : 0}
        role="combobox"
        aria-expanded={isOpen}
      >
        <div className="searchable-trigger-content">
          {selectedOption ? (
            <div className="searchable-selected-view" title={selectedOption.label}>
              <span className="searchable-selected-label">{selectedOption.label}</span>
            </div>
          ) : (
            <span className="searchable-placeholder">{placeholder}</span>
          )}
        </div>

        <div className="searchable-trigger-actions">
          {allowClear && selectedOption && !disabled && (
            <button
              type="button"
              className="searchable-clear-btn"
              onClick={(e) => {
                e.stopPropagation();
                onChange('', null);
              }}
              title="Clear selection"
            >
              ✕
            </button>
          )}
          <span className="searchable-arrow-indicator">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </span>
        </div>
      </div>

      {isOpen &&
        createPortal(
          <div ref={menuRef} className="searchable-dropdown-menu" style={menuStyle} onKeyDown={handleKeyDown}>
            <div className="searchable-search-wrapper" onClick={(e) => e.stopPropagation()}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                className="searchable-search-input"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setHighlightIndex(0);
                }}
                placeholder={searchPlaceholder}
                autoComplete="off"
              />
            </div>

            <div className="searchable-options-list" role="listbox">
              {displayOptions.length === 0 ? (
                <div className="searchable-no-options">No options match "{searchTerm}"</div>
              ) : (
                displayOptions.map((opt, index) => {
                  const isSelected = selectedOption && selectedOption.value === opt.value;
                  const isHighlighted = highlightIndex === index;
                  return (
                    <div
                      key={`${opt.value}-${index}`}
                      className={`searchable-option-item ${isSelected ? 'is-selected' : ''} ${
                        isHighlighted ? 'is-highlighted' : ''
                      }`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(opt);
                      }}
                      onMouseEnter={() => setHighlightIndex(index)}
                    >
                      <div className="searchable-option-main">
                        <span>{opt.label}</span>
                        {opt.sublabel && <span className="searchable-option-sub">{opt.sublabel}</span>}
                      </div>
                      {isSelected && <span style={{ color: '#0284c7', fontWeight: 700 }}>✓</span>}
                    </div>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
