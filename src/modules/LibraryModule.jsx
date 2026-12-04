import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookMarked, BookmarkPlus, CheckCircle2, Download, Edit3, FileText, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { confirmPinDelete, showSuccess, showToast } from '../utils/swal';

export default function LibraryModule({ selectedChildId }) {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    students,
    libraryBooks,
    setLibraryBooks,
    libraryIssues,
    setLibraryIssues,
    getStatusOptions,
    hasPermission,
    logActivity,
    moveToRecycleBin,
  } = useApp();

  const canManage = hasPermission('library', 'create') || hasPermission('library', 'edit');
  const canDelete = hasPermission('library', 'delete');
  const isStudentOrParent = ['STUDENT', 'PARENT'].includes(currentUser?.role);
  const [subTab, setSubTab] = useState(isStudentOrParent ? 'issues' : 'books');
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'BOOK_FORM' | 'ISSUE_FORM'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [reservations, setReservations] = useState([
    {
      id: 'RES-101',
      book_title: 'Concepts of Physics Vol. 1',
      student_name: 'Aarav Sharma',
      reserved_on: '2026-12-03',
      status: 'READY_FOR_PICKUP',
    },
  ]);

  const [editingBook, setEditingBook] = useState(null);
  const [bookForm, setBookForm] = useState({});
  const [issueForm, setIssueForm] = useState({});

  const libraryStatuses = getStatusOptions(activeTenantId, 'LIBRARY', true);
  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantBooks = libraryBooks.filter((b) => b.tenant_id === activeTenantId);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenantBooks.filter(
      (b) =>
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    );
  }, [tenantBooks, search]);

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return libraryIssues
      .filter((i) => i.tenant_id === activeTenantId)
      .filter((i) => {
        if (currentUser?.role === 'STUDENT') return i.student_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return i.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        return true;
      })
      .filter((i) => {
        const stuName = tenantStudents.find((s) => s.id === i.student_id)?.full_name || '';
        const bookTitle = tenantBooks.find((b) => b.id === i.book_id)?.title || '';
        const matchQ = !q || stuName.toLowerCase().includes(q) || bookTitle.toLowerCase().includes(q);
        const matchStatus = !statusFilter || i.status_code === statusFilter;
        return matchQ && matchStatus;
      });
  }, [libraryIssues, activeTenantId, currentUser, selectedChildId, tenantStudents, tenantBooks, search, statusFilter]);

  const activeList = subTab === 'books' ? filteredBooks : subTab === 'issues' ? filteredIssues : reservations;
  const { rows: paginatedRows, safePage } = paginateItems(activeList, page, pageSize);

  const openAddBook = () => {
    setEditingBook(null);
    setBookForm({ isbn: '', title: '', author: '', category: 'Textbooks', total_copies: 10, available_copies: 10, shelf: 'Rack A-01', is_ebook: false, ebook_url: '' });
    setViewMode('BOOK_FORM');
  };

  const openEditBook = (b) => {
    setEditingBook(b);
    setBookForm({ ...b });
    setViewMode('BOOK_FORM');
  };

  const saveBook = (e) => {
    e.preventDefault();
    if (editingBook) {
      setLibraryBooks((prev) => prev.map((b) => (b.id === editingBook.id ? { ...b, ...bookForm } : b)));
      logActivity('Library', 'Book Updated', bookForm.title);
      showSuccess('Book Updated');
    } else {
      setLibraryBooks((prev) => [{ ...bookForm, id: `BK-${Date.now()}`, tenant_id: activeTenantId }, ...prev]);
      logActivity('Library', 'Book Added', bookForm.title);
      showSuccess('Book Added to Catalog');
    }
    setViewMode('LIST');
  };

  const deleteBook = async (b) => {
    const ok = await confirmPinDelete(`Delete book "${b.title}"?`, activeInstitution?.delete_pin || '1234');
    if (!ok) return;
    moveToRecycleBin('Library Book', b.title, b);
    setLibraryBooks((prev) => prev.filter((item) => item.id !== b.id));
    showToast('Book moved to 15-day Recycle Bin', 'warning');
  };

  const reserveBook = (book) => {
    const stuName = currentUser?.role === 'STUDENT' ? currentUser.full_name : tenantStudents[0]?.full_name || 'Student';
    setReservations((prev) => [
      {
        id: `RES-${Date.now()}`,
        book_title: book.title,
        student_name: stuName,
        reserved_on: new Date().toISOString().slice(0, 10),
        status: 'QUEUED',
      },
      ...prev,
    ]);
    logActivity('Library', 'Book Reserved', `${book.title} by ${stuName}`);
    showToast(`Reserved "${book.title}"`, 'success');
  };

  const fulfillReservation = (res) => {
    setReservations((prev) => prev.map((r) => (r.id === res.id ? { ...r, status: 'ISSUED' } : r)));
    showToast(`Reservation issued for ${res.student_name}`, 'success');
  };

  const waiveFine = (issue) => {
    setLibraryIssues((prev) => prev.map((i) => (i.id === issue.id ? { ...i, fine_amount: 0, fine_waived: true } : i)));
    logActivity('Library', 'Fine Waived', `Issue ${issue.id} fine waived`);
    showToast('Library fine waived', 'info');
  };

  const openIssueBook = () => {
    setIssueForm({
      book_id: tenantBooks[0]?.id || '',
      student_id: tenantStudents[0]?.id || '',
      issue_date: new Date().toISOString().slice(0, 10),
      due_date: '2026-12-14',
      fine_amount: 0,
      status_code: libraryStatuses[0]?.value || 'ISSUED',
    });
    setViewMode('ISSUE_FORM');
  };

  const saveIssue = (e) => {
    e.preventDefault();
    setLibraryIssues((prev) => [{ ...issueForm, id: `ISS-${Date.now()}`, tenant_id: activeTenantId, return_date: '' }, ...prev]);
    setLibraryBooks((prev) =>
      prev.map((b) =>
        b.id === issueForm.book_id ? { ...b, available_copies: Math.max(0, Number(b.available_copies) - 1) } : b
      )
    );
    showSuccess('Book Issued');
    setViewMode('LIST');
  };

  const markReturned = (issue) => {
    setLibraryIssues((prev) =>
      prev.map((i) =>
        i.id === issue.id
          ? { ...i, status_code: 'RETURNED', return_date: new Date().toISOString().slice(0, 10) }
          : i
      )
    );
    setLibraryBooks((prev) =>
      prev.map((b) =>
        b.id === issue.book_id ? { ...b, available_copies: Math.min(b.total_copies, Number(b.available_copies) + 1) } : b
      )
    );
    showToast('Book marked returned');
  };

  if (viewMode === 'BOOK_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Catalog
            </button>
            <h2 className="erp-card-title">{editingBook ? `Edit Book — ${editingBook.title}` : 'Add Library Book'}</h2>
          </div>
          <button type="submit" form="book-form" className="erp-btn-primary">
            <Save size={15} /> Save Book
          </button>
        </div>

        <form id="book-form" onSubmit={saveBook} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">ISBN *</label><input className="erp-form-input" required value={bookForm.isbn || ''} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Title *</label><input className="erp-form-input" required value={bookForm.title || ''} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Author *</label><input className="erp-form-input" required value={bookForm.author || ''} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Category</label><input className="erp-form-input" value={bookForm.category || ''} onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Total Copies</label><input type="number" className="erp-form-input" value={bookForm.total_copies || 1} onChange={(e) => setBookForm({ ...bookForm, total_copies: Number(e.target.value), available_copies: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Shelf Rack</label><input className="erp-form-input" value={bookForm.shelf || ''} onChange={(e) => setBookForm({ ...bookForm, shelf: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13.5, fontWeight: 600 }}>
              <input type="checkbox" checked={Boolean(bookForm.is_ebook)} onChange={(e) => setBookForm({ ...bookForm, is_ebook: e.target.checked })} />
              Available as Digital E-Book PDF
            </label>
            {bookForm.is_ebook && (
              <input className="erp-form-input" style={{ flex: 1 }} placeholder="E-Book Resource Label or Chapter Reference" value={bookForm.ebook_url || ''} onChange={(e) => setBookForm({ ...bookForm, ebook_url: e.target.value })} />
            )}
          </div>
        </form>
      </div>
    );
  }

  if (viewMode === 'ISSUE_FORM') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Register
            </button>
            <h2 className="erp-card-title">Issue Book to Student</h2>
          </div>
          <button type="submit" form="issue-form" className="erp-btn-primary">
            <Save size={15} /> Issue Book
          </button>
        </div>

        <form id="issue-form" onSubmit={saveIssue} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Book *</label><SearchableSelect options={tenantBooks.map((b) => ({ value: b.id, label: b.title, sublabel: `${b.available_copies} avail` }))} value={issueForm.book_id || ''} onChange={(val) => setIssueForm({ ...issueForm, book_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={issueForm.student_id || ''} onChange={(val) => setIssueForm({ ...issueForm, student_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Issue Date *</label><input type="date" className="erp-form-input" required value={issueForm.issue_date || ''} onChange={(e) => setIssueForm({ ...issueForm, issue_date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Due Date *</label><input type="date" className="erp-form-input" required value={issueForm.due_date || ''} onChange={(e) => setIssueForm({ ...issueForm, due_date: e.target.value })} /></div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}><label className="erp-form-label">Status (Master)</label><SearchableSelect options={libraryStatuses} value={issueForm.status_code || ''} onChange={(val) => setIssueForm({ ...issueForm, status_code: val })} /></div>
        </form>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookMarked size={18} color="#0284c7" />
          Library Management &amp; Book Issue Register
        </h2>
        <button
          type="button"
          className="erp-btn-secondary erp-btn-sm"
          onClick={() => {
            if (subTab === 'books') {
              exportToExcel({
                fileName: 'library_catalog',
                sheetName: 'Books',
                columns: [
                  { header: 'ISBN', key: 'isbn' },
                  { header: 'Title', key: 'title' },
                  { header: 'Author', key: 'author' },
                  { header: 'Category', key: 'category' },
                  { header: 'Shelf', key: 'shelf' },
                  { header: 'Available', key: 'available_copies' },
                  { header: 'Total Copies', key: 'total_copies' },
                ],
                rows: filteredBooks,
              });
            } else {
              exportToExcel({
                fileName: 'library_issues',
                sheetName: 'Issues',
                columns: [
                  { header: 'Book', get: (r) => tenantBooks.find((b) => b.id === r.book_id)?.title || r.book_id },
                  { header: 'Student', get: (r) => tenantStudents.find((s) => s.id === r.student_id)?.full_name || r.student_id },
                  { header: 'Issue Date', key: 'issue_date' },
                  { header: 'Due Date', key: 'due_date' },
                  { header: 'Fine', key: 'fine_amount' },
                  { header: 'Status', key: 'status_code' },
                ],
                rows: filteredIssues,
              });
            }
            showSuccess('Library Data Exported');
          }}
        >
          <Download size={14} /> Export Excel
        </button>
      </div>

      <div className="erp-tabs">
        <button type="button" className={`erp-tab-btn ${subTab === 'books' ? 'active' : ''}`} onClick={() => { setSubTab('books'); setPage(1); setSearch(''); }}>
          Book Catalog ({tenantBooks.length})
        </button>
        <button type="button" className={`erp-tab-btn ${subTab === 'issues' ? 'active' : ''}`} onClick={() => { setSubTab('issues'); setPage(1); setSearch(''); }}>
          Issue &amp; Return Register ({filteredIssues.length})
        </button>
        <button type="button" className={`erp-tab-btn ${subTab === 'reservations' ? 'active' : ''}`} onClick={() => { setSubTab('reservations'); setPage(1); setSearch(''); }}>
          Hold Reservations ({reservations.length})
        </button>
      </div>

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={subTab === 'books' ? 'Search title, author, ISBN...' : 'Search student or book title...'}
        statusOptions={subTab === 'issues' ? libraryStatuses : []}
        statusValue={statusFilter}
        onStatusChange={subTab === 'issues' ? (val) => { setStatusFilter(val); setPage(1); } : undefined}
        actionLabel={canManage && subTab !== 'reservations' ? (subTab === 'books' ? 'Add Book' : 'Issue Book') : ''}
        onAction={canManage && subTab !== 'reservations' ? (subTab === 'books' ? openAddBook : openIssueBook) : null}
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'books' ? (
              <tr>
                <th>ISBN</th>
                <th>Title &amp; Format</th>
                <th>Author</th>
                <th>Category</th>
                <th>Shelf</th>
                <th>Copies</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            ) : subTab === 'issues' ? (
              <tr>
                <th>Book</th>
                <th>Student</th>
                <th>Issued</th>
                <th>Due Date</th>
                <th>Fine (₹10/day)</th>
                <th>Status</th>
                {canManage && <th style={{ textAlign: 'right' }}>Action</th>}
              </tr>
            ) : (
              <tr>
                <th>Book Title</th>
                <th>Student</th>
                <th>Reserved Date</th>
                <th>Queue Status</th>
                {canManage && <th style={{ textAlign: 'right' }}>Action</th>}
              </tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={7} className="erp-empty-cell">No library records found.</td></tr>
            ) : subTab === 'books' ? (
              paginatedRows.map((b) => (
                <tr key={b.id}>
                  <td><code style={{ color: '#0284c7', fontWeight: 700 }}>{b.isbn}</code></td>
                  <td>
                    <strong>{b.title}</strong>
                    {b.is_ebook && (
                      <button
                        type="button"
                        className="erp-status-pill pill-purple"
                        style={{ marginLeft: 6, border: 'none', cursor: 'pointer' }}
                        onClick={() => showToast(`Opened Digital E-Book: ${b.title}`, 'info')}
                      >
                        <FileText size={10} style={{ marginRight: 3 }} /> E-Book PDF
                      </button>
                    )}
                  </td>
                  <td>{b.author}</td>
                  <td><span className="erp-status-pill pill-blue">{b.category}</span></td>
                  <td>{b.shelf}</td>
                  <td><strong>{b.available_copies}</strong> / {b.total_copies}</td>
                  <td>
                    <div className="erp-actions-group">
                      <button type="button" className="erp-btn-secondary erp-btn-sm" title="Reserve Hold" onClick={() => reserveBook(b)}>
                        <BookmarkPlus size={12} /> Reserve
                      </button>
                      {canManage && (
                        <button type="button" className="erp-btn-icon btn-edit" onClick={() => openEditBook(b)}>
                          <Edit3 size={14} />
                        </button>
                      )}
                      {canDelete && (
                        <button type="button" className="erp-btn-icon btn-delete" title="Delete Book" onClick={() => deleteBook(b)}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : subTab === 'issues' ? (
              paginatedRows.map((row) => {
                const stu = tenantStudents.find((s) => s.id === row.student_id);
                const book = tenantBooks.find((b) => b.id === row.book_id);
                const fine = Number(row.fine_amount || 0);
                return (
                  <tr key={row.id}>
                    <td><strong>{book?.title || row.book_id}</strong></td>
                    <td>{stu?.full_name || row.student_id}</td>
                    <td>{row.issue_date}</td>
                    <td>{row.due_date}</td>
                    <td>
                      {fine > 0 ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <strong style={{ color: '#ef4444' }}>₹{fine}</strong>
                          {canManage && (
                            <button type="button" className="erp-btn-secondary erp-btn-sm" style={{ padding: '2px 6px', fontSize: 10.5 }} onClick={() => waiveFine(row)}>
                              Waive
                            </button>
                          )}
                        </div>
                      ) : row.fine_waived ? (
                        <span style={{ fontSize: 11.5, color: '#059669' }}>Waived</span>
                      ) : (
                        '₹0'
                      )}
                    </td>
                    <td><StatusBadge moduleKey="LIBRARY" statusCode={row.status_code} /></td>
                    {canManage && (
                      <td style={{ textAlign: 'right' }}>
                        {row.status_code !== 'RETURNED' ? (
                          <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => markReturned(row)}>
                            <RotateCcw size={13} /> Return
                          </button>
                        ) : (
                          <span style={{ fontSize: 12, color: '#059669' }}>Returned ({row.return_date})</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })
            ) : (
              paginatedRows.map((res) => (
                <tr key={res.id}>
                  <td><strong>{res.book_title}</strong></td>
                  <td>{res.student_name}</td>
                  <td>{res.reserved_on}</td>
                  <td>
                    <span className={`erp-status-pill ${res.status === 'ISSUED' ? 'pill-green' : 'pill-amber'}`}>
                      {res.status === 'READY_FOR_PICKUP' ? 'Ready for Pickup' : res.status === 'ISSUED' ? 'Issued' : 'In Hold Queue'}
                    </span>
                  </td>
                  {canManage && (
                    <td style={{ textAlign: 'right' }}>
                      {res.status !== 'ISSUED' && (
                        <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => fulfillReservation(res)}>
                          <CheckCircle2 size={12} /> Issue Hold
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={safePage} totalItems={activeList.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
