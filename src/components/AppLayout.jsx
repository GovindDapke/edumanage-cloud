import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Briefcase,
  Building2,
  Bus,
  Calendar,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  CreditCard,
  Crown,
  FlaskConical,
  Globe,
  GraduationCap,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  PlaneTakeoff,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sliders,
  Trophy,
  UserCircle,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import Swal from '../utils/swal';

export default function AppLayout({ activeTab, setActiveTab, children }) {
  const {
    currentUser,
    institutions,
    activeTenantId,
    activeInstitution,
    superAdminSelectedTenantId,
    setSuperAdminSelectedTenantId,
    hasPermission,
    notices,
    students,
    fees,
    language,
    setLanguage,
    logout,
    resetDemoData,
  } = useApp();

  const tr = (enLabel, hiLabel) => (language === 'hi' ? hiLabel : enLabel);

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [hoveredCat, setHoveredCat] = useState(null);
  const [openGroupId, setOpenGroupId] = useState(null);
  const [popoverPos, setPopoverPos] = useState({ top: 64, notchY: 16 });
  const [activeHeaderDropdown, setActiveHeaderDropdown] = useState(null); // 'tenant' | 'notif' | 'profile' | 'search' | null
  const [quickQuery, setQuickQuery] = useState('');
  const hoverTimeoutRef = useRef(null);

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';
  const enabledModules = activeInstitution?.enabled_modules || [];
  const isModuleVisible = (modKey) => isSuperAdmin || enabledModules.includes(modKey);

  // Close dropdowns on outside trigger
  useEffect(() => {
    const handleClose = (e) => {
      if (!e.detail?.exceptId?.startsWith('header-')) {
        setActiveHeaderDropdown(null);
      }
      setHoveredCat(null);
    };
    window.addEventListener('close-all-dropdowns', handleClose);
    return () => window.removeEventListener('close-all-dropdowns', handleClose);
  }, []);

  const categories = useMemo(() => {
    const role = currentUser?.role;
    const classLabel = activeInstitution?.institution_type === 'COLLEGE' ? 'Courses' : 'Classes';
    const sectionLabel = activeInstitution?.institution_type === 'COLLEGE' ? 'Semesters' : 'Sections';

    if (role === 'SUPER_ADMIN') {
      return [
        { id: 'super_dashboard', label: 'Dashboard', icon: Crown, items: [] },
        {
          id: 'super_controls',
          label: 'Platform Control',
          icon: Building2,
          items: [
            { id: 'super_institutions', label: 'All Institutions', icon: Building2 },
            { id: 'super_schools', label: 'Schools List', icon: GraduationCap },
            { id: 'super_colleges', label: 'Colleges List', icon: BookOpen },
            { id: 'super_blocked', label: 'Blocked List', icon: ShieldCheck },
          ],
        },
        {
          id: 'master_cat',
          label: 'Master',
          icon: Layers,
          items: [
            { id: 'master_classes', label: classLabel, icon: BookOpen },
            { id: 'master_sections', label: sectionLabel, icon: Layers },
            { id: 'master_subjects', label: 'Subjects', icon: BookOpen },
            { id: 'master_years', label: 'Academic Years', icon: Calendar },
            { id: 'master_roles', label: 'Roles', icon: ShieldCheck },
            { id: 'master_statuses', label: 'Statuses', icon: Sliders },
            { id: 'institution_setup', label: 'Institution Setup', icon: Settings },
          ],
        },
        {
          id: 'tenant_ops',
          label: 'Operations',
          icon: LayoutDashboard,
          items: [
            { id: 'dashboard', label: tr('Tenant Dashboard', 'संस्थान डैशबोर्ड'), icon: LayoutDashboard },
            { id: 'students', label: tr('Students', 'छात्र प्रबंधन'), icon: GraduationCap },
            { id: 'users', label: tr('Users', 'उपयोगकर्ता'), icon: Users },
            { id: 'front_desk', label: tr('Front Desk', 'फ्रंट डेस्क'), icon: ClipboardList },
            { id: 'attendance', label: tr('Attendance', 'उपस्थिति'), icon: CheckSquare },
            { id: 'homework', label: tr('Homework', 'गृहकार्य'), icon: BookOpenCheck },
            { id: 'leaves', label: tr('Leave Requests', 'अवकाश आवेदन'), icon: PlaneTakeoff },
            { id: 'timetable', label: tr('Timetable', 'समय सारिणी'), icon: Calendar },
            { id: 'exams', label: tr('Examinations', 'परीक्षा व अंक'), icon: Award },
            { id: 'lab', label: tr('Laboratory', 'प्रयोगशाला'), icon: FlaskConical },
            { id: 'fees', label: tr('Fees & Accounts', 'शुल्क व लेखा'), icon: CreditCard },
            { id: 'payroll', label: tr('Staff & Payroll', 'वेतन व बायोमेट्रिक'), icon: Briefcase },
            { id: 'library', label: tr('Library', 'पुस्तकालय'), icon: BookMarked },
            { id: 'transport', label: tr('Student Bus', 'परिवहन व बस'), icon: Bus },
            { id: 'sports', label: tr('Sports & Clubs', 'खेल व क्लब'), icon: Trophy },
            { id: 'community', label: tr('Chat & Discipline', 'संवाद व अनुशासन'), icon: MessageCircle },
            { id: 'notices', label: tr('Notices & WhatsApp', 'सूचना व संदेश'), icon: Bell },
            { id: 'events', label: tr('Events Calendar', 'कार्यक्रम कैलेंडर'), icon: CalendarDays },
            { id: 'audit_recycle', label: tr('Audit & Recycle Bin', 'ऑडिट व रीसायकल बिन'), icon: History },
            { id: 'reports', label: tr('Reports', 'रिपोर्ट्स'), icon: BarChart3 },
          ],
        },
      ];
    }

    // Unified RBAC-driven sidebar for Institution Admin, Principal, Accountant, Receptionist, Teacher, Custom Roles, Student, and Parent
    return [
      { id: 'dashboard', label: tr('Dashboard', 'डैशबोर्ड'), icon: LayoutDashboard, items: [] },
      {
        id: 'students_cat',
        label: tr('Students', 'छात्र'),
        icon: GraduationCap,
        items: [
          hasPermission('students', 'view') && { id: 'students', label: tr('Admissions & Students', 'प्रवेश व छात्र'), icon: GraduationCap },
          hasPermission('front_desk', 'view') && { id: 'front_desk', label: tr('Front Desk', 'फ्रंट डेस्क व गेट पास'), icon: ClipboardList },
          hasPermission('attendance', 'view') && { id: 'attendance', label: tr('Attendance', 'उपस्थिति'), icon: CheckSquare },
          hasPermission('leaves', 'view') && { id: 'leaves', label: tr('Leave Requests', 'अवकाश आवेदन'), icon: PlaneTakeoff },
        ].filter(Boolean),
      },
      {
        id: 'academics_cat',
        label: tr('Academics', 'शैक्षणिक'),
        icon: BookOpen,
        items: [
          hasPermission('homework', 'view') && { id: 'homework', label: tr('Homework', 'गृहकार्य'), icon: BookOpenCheck },
          hasPermission('timetable', 'view') && { id: 'timetable', label: tr('Timetable', 'समय सारिणी'), icon: Calendar },
          hasPermission('exams', 'view') && { id: 'exams', label: tr('Examinations & Marks', 'परीक्षा व अंक'), icon: Award },
          hasPermission('lab', 'view') && { id: 'lab', label: tr('Laboratory', 'प्रयोगशाला'), icon: FlaskConical },
        ].filter(Boolean),
      },
      hasPermission('fees', 'view') && { id: 'fees', label: tr('Fees & Accounts', 'शुल्क व व्यय'), icon: CreditCard, items: [] },
      hasPermission('payroll', 'view') && { id: 'payroll', label: tr('Staff & Payroll', 'स्टाफ व वेतन'), icon: Briefcase, items: [] },
      {
        id: 'campus_cat',
        label: tr('Campus Services', 'परिसर सेवाएँ'),
        icon: Bus,
        items: [
          hasPermission('library', 'view') && { id: 'library', label: tr('Library', 'पुस्तकालय'), icon: BookMarked },
          hasPermission('transport', 'view') && { id: 'transport', label: tr('Student Bus', 'बस व ट्रैकिंग'), icon: Bus },
          hasPermission('sports', 'view') && { id: 'sports', label: tr('Sports & Clubs', 'खेल व मैदान'), icon: Trophy },
        ].filter(Boolean),
      },
      {
        id: 'comm_cat',
        label: tr('Communication', 'संवाद'),
        icon: Bell,
        items: [
          hasPermission('community', 'view') && { id: 'community', label: tr('Chat & Discipline', 'चैट व अनुशासन'), icon: MessageCircle },
          hasPermission('notices', 'view') && { id: 'notices', label: tr('Notices & WhatsApp', 'सूचनाएँ'), icon: Bell },
          hasPermission('events', 'view') && { id: 'events', label: tr('Events Calendar', 'कैलेंडर'), icon: CalendarDays },
        ].filter(Boolean),
      },
      hasPermission('audit_recycle', 'view') && { id: 'audit_recycle', label: tr('Audit & Recycle Bin', 'ऑडिट व रीसायकल'), icon: History, items: [] },
      hasPermission('reports', 'view') && { id: 'reports', label: tr('Reports', 'रिपोर्ट्स'), icon: BarChart3, items: [] },
      hasPermission('users', 'view') && { id: 'users', label: tr('Users', 'उपयोगकर्ता'), icon: Users, items: [] },
      {
        id: 'master_cat',
        label: tr('Master', 'मास्टर सेटिंग'),
        icon: Layers,
        items: [
          hasPermission('master_classes', 'view') && { id: 'master_classes', label: classLabel, icon: BookOpen },
          hasPermission('master_sections', 'view') && { id: 'master_sections', label: sectionLabel, icon: Layers },
          hasPermission('master_subjects', 'view') && { id: 'master_subjects', label: tr('Subjects', 'विषय'), icon: BookOpen },
          hasPermission('master_years', 'view') && { id: 'master_years', label: tr('Academic Years', 'शैक्षणिक वर्ष'), icon: Calendar },
          hasPermission('master_roles', 'view') && { id: 'master_roles', label: tr('Roles', 'भूमिकाएँ'), icon: ShieldCheck },
          hasPermission('master_statuses', 'view') && { id: 'master_statuses', label: tr('Statuses', 'स्थिति मास्टर'), icon: Sliders },
          hasPermission('master_setup', 'view') && { id: 'institution_setup', label: tr('Institution Setup', 'संस्थान सेटअप'), icon: Settings },
        ].filter(Boolean),
      },
    ].filter((c) => c && (c.id === 'dashboard' || c.items.length > 0 || !c.id.endsWith('_cat')));
  }, [currentUser, activeInstitution, hasPermission, language]);

  const activeCategoryObj = categories.find(
    (c) => c.id === activeTab || c.items.some((sub) => sub.id === activeTab)
  );

  // Sync the active accordion submenu when navigating directly to a module item
  useEffect(() => {
    if (activeCategoryObj?.items?.length > 0) {
      setOpenGroupId(activeCategoryObj.id);
    } else {
      setOpenGroupId(null);
    }
  }, [activeCategoryObj?.id, activeCategoryObj?.items?.length]);

  const activeLabel =
    activeTab === 'profile'
      ? 'My Profile'
      : categories.flatMap((c) => (c.items.length ? c.items : [c])).find((i) => i.id === activeTab)?.label ||
        (isSuperAdmin ? 'SaaS Overview' : 'Overview');

  const tenantNotices = notices.filter((n) => n.tenant_id === activeTenantId);

  const quickSearchResults = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    const navTargets = [
      ...categories.flatMap((c) => (c.items.length ? c.items : [c])),
      { id: 'profile', label: 'My Profile & Password' },
    ];
    navTargets.forEach((item) => {
      if (item.label.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)) {
        results.push({ key: `nav-${item.id}`, title: item.label, sub: 'Screen / Module', tab: item.id });
      }
    });

    if (hasPermission('students', 'view')) {
      students
        .filter((s) => s.tenant_id === activeTenantId)
        .filter((s) => s.full_name.toLowerCase().includes(q) || s.admission_no.toLowerCase().includes(q) || s.roll_no.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((s) => {
          results.push({ key: `stu-${s.id}`, title: s.full_name, sub: `Student • ${s.admission_no}`, tab: 'students' });
        });
    }

    if (hasPermission('fees', 'view')) {
      fees
        .filter((f) => f.tenant_id === activeTenantId)
        .filter((f) => f.invoice_no.toLowerCase().includes(q) || f.fee_head.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((f) => {
          results.push({ key: `fee-${f.id}`, title: `${f.invoice_no} — ${f.fee_head}`, sub: `Fee Invoice • ₹${f.amount}`, tab: 'fees' });
        });
    }

    return results.slice(0, 8);
  }, [quickQuery, categories, hasPermission, students, fees, activeTenantId]);

  const initials = currentUser?.name
    ? currentUser.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : 'EM';

  const roleLabels = {
    SUPER_ADMIN: 'Super Admin',
    INSTITUTION_ADMIN: 'Institution Admin',
    TEACHER: 'Faculty',
    STUDENT: 'Student',
    PARENT: 'Parent',
  };

  const handleMouseEnterCat = (cat, e) => {
    if (!isCollapsed || cat.items.length === 0) {
      setHoveredCat(null);
      return;
    }
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    const cardHeight = Math.min(cat.items.length * 40 + 60, 400);
    let targetTop = rect.top - 6;
    if (targetTop + cardHeight > window.innerHeight - 16) {
      targetTop = Math.max(16, window.innerHeight - 16 - cardHeight);
    }
    setPopoverPos({
      top: targetTop,
      notchY: Math.max(12, rect.top + rect.height / 2 - targetTop),
    });
    setHoveredCat(cat);
  };

  const handleMouseLeaveCat = () => {
    if (!isCollapsed) return;
    hoverTimeoutRef.current = setTimeout(() => setHoveredCat(null), 160);
  };

  const handleCatClick = (cat, e) => {
    if (cat.items.length === 0) {
      setOpenGroupId(null);
      setActiveTab(cat.id);
      setHoveredCat(null);
      setIsMobileOpen(false);
      return;
    }
    if (!isCollapsed) {
      setOpenGroupId((prev) => (prev === cat.id ? null : cat.id));
    } else {
      // Navigate to first item on click or keep flyout open
      if (hoveredCat?.id === cat.id) {
        setActiveTab(cat.items[0].id);
        setHoveredCat(null);
      } else if (e?.currentTarget) {
        handleMouseEnterCat(cat, e);
      }
    }
  };

  return (
    <div className="enterprise-app">
      {isMobileOpen && <div className="sidebar-backdrop" onClick={() => setIsMobileOpen(false)} />}

      {/* Exact TrueElements Modern Light Sidebar */}
      <aside className={`app-sidebar-modern ${isCollapsed ? 'is-collapsed' : 'is-expanded'} ${isMobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand-box">
          <div
            className="brand-logo-trigger"
            onClick={() => setActiveTab(isSuperAdmin ? 'super_dashboard' : 'dashboard')}
            title="EduManage Cloud SaaS"
          >
            <div className="brand-soundwave-icon">
              <span className="wave-bar bar-1" />
              <span className="wave-bar bar-2" />
              <span className="wave-bar bar-3" />
              <span className="wave-bar bar-4" />
            </div>
            {!isCollapsed && (
              <div className="brand-title-wrap">
                <span className="brand-name-main">
                  Edu<span className="brand-name-accent">Manage</span>
                </span>
                <span className="brand-sub-badge">{activeInstitution?.institution_type || 'SAAS HQ'}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="sidebar-rail-toggle-btn"
            onClick={() => {
              setHoveredCat(null);
              setIsCollapsed((prev) => !prev);
            }}
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse to Rail'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              {isCollapsed ? <polyline points="9 18 15 12 9 6" /> : <polyline points="15 18 9 12 15 6" />}
            </svg>
          </button>
        </div>

        <div className="sidebar-rail-scroll">
          <div className="sidebar-rail-nav">
            {!isCollapsed && (
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  color: '#94a3b8',
                  padding: '10px 18px 4px',
                  textTransform: 'uppercase',
                }}
              >
                {activeInstitution ? activeInstitution.code : 'Platform'}
              </div>
            )}

            {categories.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategoryObj?.id === cat.id;
              const isAccOpen = !isCollapsed && openGroupId === cat.id;

              return (
                <div
                  key={cat.id}
                  className="rail-nav-item-wrapper"
                  onMouseEnter={(e) => handleMouseEnterCat(cat, e)}
                  onMouseLeave={handleMouseLeaveCat}
                >
                  <button
                    type="button"
                    className={`rail-icon-btn ${isActive ? 'active-rail-btn' : ''}`}
                    onClick={(e) => handleCatClick(cat, e)}
                    title={isCollapsed ? cat.label : undefined}
                  >
                    {isActive && <span className="rail-active-indicator" />}
                    <span className="rail-svg-icon">
                      <Icon size={20} />
                    </span>
                    {!isCollapsed && <span className="rail-text-label">{cat.label}</span>}
                    {!isCollapsed && cat.items.length > 0 && (
                      <span className={`rail-chevron-icon ${isAccOpen ? 'is-open' : ''}`}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </span>
                    )}
                  </button>

                  {!isCollapsed && isAccOpen && cat.items.length > 0 && (
                    <div className="sidebar-expanded-sublist">
                      {cat.items.map((sub) => {
                        const SubIcon = sub.icon;
                        const subActive = activeTab === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            className={`expanded-subitem-btn ${subActive ? 'is-active' : ''}`}
                            onClick={() => {
                              setActiveTab(sub.id);
                              setIsMobileOpen(false);
                            }}
                          >
                            <SubIcon size={15} />
                            <span>{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className={`sidebar-bottom-profile ${activeTab === 'profile' ? 'is-active' : ''}`}
          onClick={() => {
            setHoveredCat(null);
            setActiveHeaderDropdown(null);
            setActiveTab('profile');
            setIsMobileOpen(false);
          }}
          title="Open My Profile (/profile)"
        >
          <div className="rail-user-avatar-badge">
            {currentUser?.avatar_url ? (
              <img src={currentUser.avatar_url} alt={currentUser?.name} className="profile-avatar-img" />
            ) : (
              <span>{initials}</span>
            )}
            <span className="user-online-dot" />
          </div>
          {!isCollapsed && (
            <div className="rail-user-meta">
              <span className="rail-user-name">{currentUser?.name}</span>
              <span className="rail-user-role">{roleLabels[currentUser?.role]}</span>
            </div>
          )}
        </button>
      </aside>

      {/* Collapsed Sidebar Hover Flyout Popover */}
      {isCollapsed && hoveredCat && (
        <div
          className="sidebar-hover-popover-portal"
          style={{ top: `${popoverPos.top}px` }}
          onMouseEnter={() => hoverTimeoutRef.current && clearTimeout(hoverTimeoutRef.current)}
          onMouseLeave={() => setHoveredCat(null)}
        >
          <div className="hover-bridge-hitbox" />
          <div
            className="popover-notched-tooltip"
            style={{ top: `${Math.min(popoverPos.notchY - 14, 36)}px` }}
          >
            <span className="tooltip-notch-arrow" />
            <span>{hoveredCat.label}</span>
          </div>

          <div className="popover-flyout-card">
            <div className="flyout-card-header">
              <span className="flyout-category-title">{hoveredCat.label}</span>
              <span className="flyout-count-badge">{hoveredCat.items.length} Modules</span>
            </div>
            <div className="flyout-items-list">
              {hoveredCat.items.map((sub) => {
                const SubIcon = sub.icon;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    className="flyout-menu-item"
                    onClick={() => {
                      setActiveTab(sub.id);
                      setHoveredCat(null);
                    }}
                  >
                    <SubIcon size={15} color={activeTab === sub.id ? '#0284c7' : '#64748b'} />
                    <span className="flyout-item-title">{sub.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Workspace Wrapper + Sticky White Header */}
      <div className={`workspace-wrapper ${isCollapsed ? 'collapsed-nav' : ''}`}>
        <header className="app-header-modern">
          <div className="header-left-zone">
            <button
              type="button"
              className="header-mobile-toggle-btn"
              onClick={() => setIsMobileOpen((p) => !p)}
              aria-label="Toggle Menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <nav className="header-breadcrumbs-nav">
              <span
                className="header-crumb-root"
                onClick={() => setActiveTab(isSuperAdmin ? 'super_dashboard' : 'dashboard')}
              >
                EduManage
              </span>
              <span className="header-crumb-sep">/</span>
              <span className="header-crumb-active">
                {activeLabel === 'Dashboard' ? (isSuperAdmin ? 'SaaS Overview' : 'Overview') : activeLabel}
              </span>
            </nav>
          </div>

          <div className="header-search-zone" style={{ position: 'relative' }}>
            <div className="header-quick-search-box" style={{ cursor: 'text' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="header-quick-search-input"
                placeholder={`Search ${activeInstitution ? activeInstitution.name : 'modules, students, fees'}...`}
                value={quickQuery}
                onFocus={() => quickQuery.trim() && setActiveHeaderDropdown('search')}
                onChange={(e) => {
                  setQuickQuery(e.target.value);
                  setActiveHeaderDropdown(e.target.value.trim() ? 'search' : null);
                }}
              />
              <kbd className="search-kbd-shortcut">{activeInstitution?.institution_type || 'SAAS'}</kbd>
            </div>

            {activeHeaderDropdown === 'search' && quickQuery.trim() && (
              <>
                <div className="menu-backdrop-overlay" onClick={() => setActiveHeaderDropdown(null)} />
                <div className="header-search-results-card">
                  {quickSearchResults.length === 0 ? (
                    <div style={{ padding: '10px 12px', fontSize: 12.5, color: '#64748b' }}>
                      No matching module, student, or invoice found.
                    </div>
                  ) : (
                    quickSearchResults.map((res) => (
                      <button
                        key={res.key}
                        type="button"
                        className="header-search-result-item"
                        onClick={() => {
                          setActiveTab(res.tab);
                          setQuickQuery('');
                          setActiveHeaderDropdown(null);
                        }}
                      >
                        <div style={{ fontWeight: 600, fontSize: 12.5, color: '#0f172a' }}>{res.title}</div>
                        <div style={{ fontSize: 11, color: '#0284c7' }}>{res.sub}</div>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          <div className="header-right-zone">
            <button
              type="button"
              className="erp-btn-secondary erp-btn-sm"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              title="Switch Interface Language (English / Hindi)"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}
            >
              <Globe size={14} color="#0284c7" />
              {language === 'hi' ? 'हिंदी' : 'EN'}
            </button>
            {isSuperAdmin && (
              <div className="header-plant-dropdown-wrap">
                <button
                  type="button"
                  className="plant-selector-btn"
                  onClick={() =>
                    setActiveHeaderDropdown((prev) => (prev === 'tenant' ? null : 'tenant'))
                  }
                >
                  <span className="plant-icon-cube">
                    <Building2 size={13} />
                  </span>
                  <span>{activeInstitution?.name || 'Select Tenant'}</span>
                  <span style={{ color: '#94a3b8' }}>▾</span>
                </button>

                {activeHeaderDropdown === 'tenant' && (
                  <>
                    <div className="menu-backdrop-overlay" onClick={() => setActiveHeaderDropdown(null)} />
                    <div className="plant-dropdown-popover">
                      <div className="plant-menu-header">
                        <span>Switch Tenant Context</span>
                        <span className="plant-active-badge">{institutions.length} Tenants</span>
                      </div>
                      {institutions.map((inst) => (
                        <div
                          key={inst.id}
                          className={`plant-menu-item ${inst.id === activeTenantId ? 'selected' : ''}`}
                          onClick={() => {
                            setSuperAdminSelectedTenantId(inst.id);
                            setActiveHeaderDropdown(null);
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 12.5, fontWeight: 600 }}>{inst.name}</div>
                            <div style={{ fontSize: 10.5, color: '#64748b' }}>
                              {inst.institution_type} • {inst.is_active ? 'Active' : 'Blocked'}
                            </div>
                          </div>
                          {inst.id === activeTenantId && (
                            <span style={{ color: '#02a9e8', fontWeight: 800 }}>✓</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Notification Bell */}
            <div className="header-notification-wrap">
              <button
                type="button"
                className="header-bell-btn"
                onClick={() =>
                  setActiveHeaderDropdown((prev) => (prev === 'notif' ? null : 'notif'))
                }
                title="Notices & Alerts"
              >
                <Bell size={18} />
                <span className="bell-badge-count">{tenantNotices.length}</span>
              </button>

              {activeHeaderDropdown === 'notif' && (
                <>
                  <div className="menu-backdrop-overlay" onClick={() => setActiveHeaderDropdown(null)} />
                  <div className="notifications-dropdown-card">
                    <div className="notif-header">
                      <span className="notif-title">Institution Notices</span>
                      <span className="notif-clear-btn" onClick={() => setActiveHeaderDropdown(null)}>
                        Dismiss
                      </span>
                    </div>
                    <div className="notif-list">
                      {tenantNotices.slice(0, 3).map((n) => (
                        <div
                          key={n.id}
                          className="notif-item"
                          style={{ cursor: 'pointer' }}
                          onClick={() => {
                            setActiveHeaderDropdown(null);
                            if (hasPermission('notices', 'view')) setActiveTab('notices');
                          }}
                        >
                          <div className="notif-item-title">{n.title}</div>
                          <div className="notif-item-desc">{n.channel} • {n.date}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Profile Pill */}
            <div className="header-profile-wrap">
              <div
                className="header-profile-btn"
                onClick={() =>
                  setActiveHeaderDropdown((prev) => (prev === 'profile' ? null : 'profile'))
                }
              >
                <div className="profile-avatar-circle">
                  {currentUser?.avatar_url ? (
                    <img src={currentUser.avatar_url} alt={currentUser?.name} className="profile-avatar-img" />
                  ) : (
                    initials
                  )}
                </div>
                <div className="profile-info-column">
                  <span className="profile-name-text">{currentUser?.name}</span>
                  <span className="profile-role-tag">{roleLabels[currentUser?.role]}</span>
                </div>
              </div>

              {activeHeaderDropdown === 'profile' && (
                <>
                  <div className="menu-backdrop-overlay" onClick={() => setActiveHeaderDropdown(null)} />
                  <div className="profile-dropdown-card">
                    <div
                      className="profile-card-top is-clickable"
                      onClick={() => {
                        setActiveHeaderDropdown(null);
                        setActiveTab('profile');
                      }}
                      title="Open Profile Page"
                    >
                      <div className="profile-avatar-large">
                        {currentUser?.avatar_url ? (
                          <img src={currentUser.avatar_url} alt={currentUser?.name} className="profile-avatar-img" />
                        ) : (
                          initials
                        )}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="profile-user-name">{currentUser?.name}</div>
                        <div className="profile-user-email" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {currentUser?.email}
                        </div>
                        <span className="profile-user-badge">
                          {activeInstitution?.name || 'Platform Super Admin'}
                        </span>
                      </div>
                    </div>
                    <div className="profile-card-actions">
                      <button
                        type="button"
                        className="profile-menu-action"
                        onClick={() => {
                          setActiveHeaderDropdown(null);
                          setActiveTab('profile');
                        }}
                      >
                        <UserCircle size={14} /> My Profile &amp; Password
                      </button>
                      <button
                        type="button"
                        className="profile-menu-action"
                        onClick={async () => {
                          setActiveHeaderDropdown(null);
                          const result = await Swal.confirm(
                            'Reset Demo Data?',
                            'Restore all institutions, students, receipts, and permissions to factory defaults?',
                            'Yes, Reset',
                            'Cancel'
                          );
                          if (result.isConfirmed) resetDemoData();
                        }}
                      >
                        <RotateCcw size={14} /> Reset Demo Data
                      </button>
                      <button
                        type="button"
                        className="profile-menu-action logout-action"
                        onClick={async () => {
                          setActiveHeaderDropdown(null);
                          const result = await Swal.confirm(
                            'Sign Out?',
                            'Are you sure you want to end your active session?',
                            'Yes, Sign Out',
                            'Cancel'
                          );
                          if (result.isConfirmed) logout();
                        }}
                      >
                        <LogOut size={14} /> Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="workspace-content">
          {children}
          {activeInstitution && (
            <footer
              className="no-print"
              style={{
                marginTop: 28,
                padding: '14px 18px',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                fontSize: 12,
                color: '#64748b',
                background: '#ffffff',
                borderRadius: 12,
              }}
            >
              <div>
                <strong>{activeInstitution.name}</strong>
                {activeInstitution.dise_code && <span> • DISE: <code>{activeInstitution.dise_code}</code></span>}
                {activeInstitution.license_no && <span> • License: <code>{activeInstitution.license_no}</code></span>}
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                {activeInstitution.website && (
                  <a href={activeInstitution.website} target="_blank" rel="noreferrer" style={{ color: '#0284c7', fontWeight: 600 }}>
                    Website
                  </a>
                )}
                {activeInstitution.social_links?.facebook && (
                  <a href={activeInstitution.social_links.facebook} target="_blank" rel="noreferrer" style={{ color: '#2563eb' }}>Facebook</a>
                )}
                {activeInstitution.social_links?.instagram && (
                  <a href={activeInstitution.social_links.instagram} target="_blank" rel="noreferrer" style={{ color: '#db2777' }}>Instagram</a>
                )}
                {activeInstitution.social_links?.youtube && (
                  <a href={activeInstitution.social_links.youtube} target="_blank" rel="noreferrer" style={{ color: '#dc2626' }}>YouTube</a>
                )}
                {activeInstitution.social_links?.linkedin && (
                  <a href={activeInstitution.social_links.linkedin} target="_blank" rel="noreferrer" style={{ color: '#0369a1' }}>LinkedIn</a>
                )}
              </div>
            </footer>
          )}
        </main>
      </div>
    </div>
  );
}
