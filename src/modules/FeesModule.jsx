import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bell, CreditCard, Download, Eye, IndianRupee, Layers, Mail, Printer, Receipt, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DataToolbar from '../components/common/DataToolbar';
import Pagination, { paginateItems } from '../components/common/Pagination';
import SearchableSelect from '../components/common/SearchableSelect';
import StatusBadge from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/excel';
import { confirmAction, confirmPinDelete, showError, showSuccess, showToast } from '../utils/swal';

const PAYMENT_MODES = [
  { value: 'UPI', label: 'UPI' },
  { value: 'Cash', label: 'Cash Counter' },
  { value: 'Card', label: 'Card' },
  { value: 'NetBanking', label: 'NetBanking' },
  { value: 'Cheque', label: 'Cheque' },
];

export default function FeesModule({ selectedChildId }) {
  const {
    currentUser,
    activeTenantId,
    activeInstitution,
    students,
    programs,
    divisions,
    fees,
    setFees,
    feeReceipts,
    setFeeReceipts,
    feeStructures,
    setFeeStructures,
    expenses,
    setExpenses,
    payroll,
    getStatusOptions,
    hasPermission,
    moveToRecycleBin,
    logActivity,
  } = useApp();

  const [subTab, setSubTab] = useState('invoices'); // 'invoices' | 'dues' | 'receipts' | 'structures' | 'expenses'
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'CREATE' | 'BULK' | 'PAY' | 'RECEIPT' | 'STRUCTURE' | 'EXPENSE'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [expForm, setExpForm] = useState({
    title: '',
    category: 'Utilities',
    vendor: '',
    amount: 0,
    date: new Date().toISOString().slice(0, 10),
    reimbursement: false,
    bill_ref: '',
  });

  const [structForm, setStructForm] = useState({
    program_id: '',
    fee_head: 'Tuition Fee',
    amount: 18500,
    due_day: '2026-12-20',
    frequency: 'Term',
  });

  const [bulkForm, setBulkForm] = useState({
    program_id: '',
    division_id: '',
    fee_head: 'Term 2 Tuition Fee',
    amount: 15000,
    due_date: '2026-12-20',
    skip_existing: true,
  });

  const [form, setForm] = useState({
    student_id: '',
    fee_head: 'Term 2 Tuition Fee',
    due_date: '2026-12-20',
    amount: 18000,
    discount_amount: 0,
    paid_amount: 0,
    status_code: 'PENDING',
    payment_mode: '-',
  });

  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({
    pay_amount: 0,
    payment_mode: 'UPI',
    payment_date: new Date().toISOString().slice(0, 10),
    transaction_ref: '',
    remarks: '',
  });
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [duplicateBadge, setDuplicateBadge] = useState(false);

  const handleRefundInvoice = async (inv) => {
    const paid = Number(inv.paid_amount || 0);
    if (paid <= 0) return;
    const ok = await confirmAction({
      title: `Process refund for ${inv.invoice_no}?`,
      text: `Refund ₹${paid.toLocaleString('en-IN')} back to parent/student account and mark invoice refunded?`,
      confirmButtonText: 'Yes, Process Refund',
      confirmButtonColor: '#f59e0b',
    });
    if (!ok) return;
    setFees((prev) =>
      prev.map((f) => (f.id === inv.id ? { ...f, paid_amount: 0, refunded_amount: paid, status_code: 'REFUNDED' } : f))
    );
    logActivity('Fees & Accounts', 'Fee Refund Processed', `${inv.invoice_no} refunded ₹${paid.toLocaleString('en-IN')}`);
    showSuccess('Refund Processed', `₹${paid.toLocaleString('en-IN')} marked refunded for ${inv.invoice_no}.`);
  };

  const canManage = hasPermission('fees', 'create');
  const canDelete = hasPermission('fees', 'delete');
  const programLabel = activeInstitution?.program_label || 'Class';
  const divisionLabel = activeInstitution?.division_label || 'Section';
  const feeStatuses = getStatusOptions(activeTenantId, 'FEE', true);
  const tenantStudents = students.filter((s) => s.tenant_id === activeTenantId);
  const tenantPrograms = programs.filter((p) => p.tenant_id === activeTenantId && p.is_active);
  const tenantDivisions = divisions.filter((d) => d.tenant_id === activeTenantId && d.is_active);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fees
      .filter((f) => f.tenant_id === activeTenantId)
      .filter((f) => {
        if (currentUser?.role === 'STUDENT') return f.student_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return f.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        return true;
      })
      .filter((f) => {
        if (subTab === 'dues' && Number(f.amount || 0) <= Number(f.paid_amount || 0)) return false;
        const stuName = tenantStudents.find((s) => s.id === f.student_id)?.full_name || '';
        const matchQ = !q || f.invoice_no.toLowerCase().includes(q) || f.fee_head.toLowerCase().includes(q) || stuName.toLowerCase().includes(q);
        const matchStatus = !statusFilter || f.status_code === statusFilter;
        return matchQ && matchStatus;
      });
  }, [fees, activeTenantId, currentUser, selectedChildId, tenantStudents, subTab, search, statusFilter]);

  const dueCount = useMemo(
    () =>
      fees
        .filter((f) => f.tenant_id === activeTenantId)
        .filter((f) => {
          if (currentUser?.role === 'STUDENT') return f.student_id === currentUser.student_id;
          if (currentUser?.role === 'PARENT') return f.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
          return true;
        })
        .filter((f) => Number(f.amount || 0) > Number(f.paid_amount || 0)).length,
    [fees, activeTenantId, currentUser, selectedChildId]
  );

  const filteredReceipts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feeReceipts
      .filter((r) => r.tenant_id === activeTenantId)
      .filter((r) => {
        if (currentUser?.role === 'STUDENT') return r.student_id === currentUser.student_id;
        if (currentUser?.role === 'PARENT') return r.student_id === (selectedChildId || (currentUser.child_ids || [])[0]);
        return true;
      })
      .filter((r) => {
        const stuName = tenantStudents.find((s) => s.id === r.student_id)?.full_name || '';
        return (
          !q ||
          r.receipt_no.toLowerCase().includes(q) ||
          r.invoice_no.toLowerCase().includes(q) ||
          r.fee_head.toLowerCase().includes(q) ||
          stuName.toLowerCase().includes(q)
        );
      });
  }, [feeReceipts, activeTenantId, currentUser, selectedChildId, tenantStudents, search]);

  const filteredStructures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feeStructures
      .filter((fs) => fs.tenant_id === activeTenantId)
      .filter((fs) => {
        if (!q) return true;
        const progName = tenantPrograms.find((p) => p.id === fs.program_id)?.name || '';
        return fs.fee_head.toLowerCase().includes(q) || progName.toLowerCase().includes(q) || (fs.frequency || '').toLowerCase().includes(q);
      });
  }, [feeStructures, activeTenantId, search, tenantPrograms]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses
      .filter((ex) => ex.tenant_id === activeTenantId)
      .filter((ex) => !q || ex.title.toLowerCase().includes(q) || ex.category.toLowerCase().includes(q) || (ex.vendor || '').toLowerCase().includes(q));
  }, [expenses, activeTenantId, search]);

  const activeList =
    subTab === 'receipts'
      ? filteredReceipts
      : subTab === 'structures'
      ? filteredStructures
      : subTab === 'expenses'
      ? filteredExpenses
      : filteredInvoices;
  const { rows: paginatedRows, safePage } = paginateItems(activeList, page, pageSize);

  const totalCollectedAll = fees.filter((f) => f.tenant_id === activeTenantId).reduce((s, f) => s + Number(f.paid_amount || 0), 0);
  const totalExpensesAll = expenses.filter((e) => e.tenant_id === activeTenantId && e.status === 'APPROVED').reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalPayrollPaid = payroll.filter((p) => p.tenant_id === activeTenantId && p.status === 'PAID').reduce((s, p) => s + Number(p.net_salary || 0), 0);
  const netBalance = totalCollectedAll - totalExpensesAll - totalPayrollPaid;
  const canExpenseAccess = hasPermission('expenses', 'view') || canManage;

  const openBulkGenerate = () => {
    setBulkForm({
      program_id: tenantPrograms[0]?.id || '',
      division_id: '',
      fee_head: 'Term 3 Tuition Fee',
      amount: 16500,
      due_date: '2027-01-15',
      skip_existing: true,
    });
    setViewMode('BULK');
  };

  const handleBulkGenerate = (e) => {
    e.preventDefault();
    const targetStudents = tenantStudents.filter(
      (s) =>
        (!bulkForm.program_id || s.program_id === bulkForm.program_id) &&
        (!bulkForm.division_id || s.division_id === bulkForm.division_id)
    );
    const cleanedHead = bulkForm.fee_head.trim();
    const pendingStatus = feeStatuses.find((s) => s.value === 'PENDING')?.value || feeStatuses[0]?.value || 'PENDING';
    const baseStamp = Date.now();
    const newInvoices = [];

    targetStudents.forEach((stu, idx) => {
      if (bulkForm.skip_existing) {
        const exists = fees.some(
          (f) =>
            f.tenant_id === activeTenantId &&
            f.student_id === stu.id &&
            f.fee_head.toLowerCase() === cleanedHead.toLowerCase()
        );
        if (exists) return;
      }
      newInvoices.push({
        id: `FEE-${baseStamp}-${idx}`,
        tenant_id: activeTenantId,
        invoice_no: `INV-${String(baseStamp + idx).slice(-5)}`,
        student_id: stu.id,
        fee_head: cleanedHead,
        due_date: bulkForm.due_date,
        amount: Number(bulkForm.amount),
        paid_amount: 0,
        status_code: pendingStatus,
        payment_mode: '-',
      });
    });

    if (newInvoices.length === 0) {
      showError('No Invoices Generated', 'All students in this selection already have this fee head billed.');
      return;
    }

    setFees((prev) => [...newInvoices, ...prev]);
    showSuccess('Bulk Invoices Generated', `Created ${newInvoices.length} invoice(s) for ${cleanedHead}.`);
    setViewMode('LIST');
  };

  const handleExportFees = () => {
    const today = new Date().toISOString().slice(0, 10);
    if (subTab === 'receipts') {
      exportToExcel({
        filename: `${activeInstitution?.code || activeTenantId}_Receipts_${today}.xlsx`,
        sheetName: 'Receipts',
        columns: [
          { header: 'Receipt No', key: 'receipt_no' },
          { header: 'Date', key: 'payment_date' },
          { header: 'Invoice No', key: 'invoice_no' },
          { header: 'Student', get: (r) => tenantStudents.find((s) => s.id === r.student_id)?.full_name || r.student_id },
          { header: 'Fee Head', key: 'fee_head' },
          { header: 'Mode', key: 'payment_mode' },
          { header: 'Paid Amount', key: 'paid_amount' },
        ],
        rows: filteredReceipts,
      });
    } else {
      exportToExcel({
        filename: `${activeInstitution?.code || activeTenantId}_Fee_Invoices_${today}.xlsx`,
        sheetName: 'Invoices',
        columns: [
          { header: 'Invoice No', key: 'invoice_no' },
          { header: 'Student', get: (f) => tenantStudents.find((s) => s.id === f.student_id)?.full_name || f.student_id },
          { header: 'Fee Head', key: 'fee_head' },
          { header: 'Due Date', key: 'due_date' },
          { header: 'Total Amount', key: 'amount' },
          { header: 'Paid Amount', key: 'paid_amount' },
          { header: 'Balance', get: (f) => Math.max(0, Number(f.amount || 0) - Number(f.paid_amount || 0)) },
          { header: 'Status', key: 'status_code' },
        ],
        rows: filteredInvoices,
      });
    }
    showSuccess('Excel Exported');
  };

  const openCreateInvoice = () => {
    setForm({
      student_id: tenantStudents[0]?.id || '',
      fee_head: 'Term 3 Tuition Fee',
      due_date: '2027-01-15',
      amount: 18500,
      discount_amount: 0,
      paid_amount: 0,
      status_code: feeStatuses.find((s) => s.value === 'PENDING')?.value || feeStatuses[0]?.value || 'PENDING',
      payment_mode: '-',
    });
    setViewMode('CREATE');
  };

  const handleSaveInvoice = (e) => {
    e.preventDefault();
    const gross = Number(form.amount || 0);
    const disc = Math.max(0, Number(form.discount_amount || 0));
    const netAmount = Math.max(0, gross - disc);
    setFees((prev) => [
      {
        ...form,
        gross_amount: gross,
        discount_amount: disc,
        amount: netAmount,
        id: `FEE-${Date.now()}`,
        tenant_id: activeTenantId,
        invoice_no: `INV-${Date.now().toString().slice(-5)}`,
      },
      ...prev,
    ]);
    showSuccess('Fee Invoice Created', disc > 0 ? `Net payable ₹${netAmount.toLocaleString('en-IN')} after ₹${disc} concession.` : '');
    setViewMode('LIST');
  };

  const handleDeleteInvoice = async (inv) => {
    const ok = await confirmPinDelete(`Delete Invoice ${inv.invoice_no}?`, activeInstitution?.delete_pin || '1234');
    if (!ok) return;
    moveToRecycleBin('Fee Invoice', `${inv.invoice_no} — ${inv.fee_head}`, inv);
    setFees((prev) => prev.filter((f) => f.id !== inv.id));
    showToast(`${inv.invoice_no} moved to Recycle Bin`, 'warning');
  };

  const applyLateFine = (inv) => {
    const fineAmt = 250;
    setFees((prev) =>
      prev.map((f) =>
        f.id === inv.id
          ? { ...f, amount: Number(f.amount) + fineAmt, late_fine: Number(f.late_fine || 0) + fineAmt, status_code: 'OVERDUE' }
          : f
      )
    );
    logActivity('Fees', 'Applied Late Fine', `${inv.invoice_no} +₹${fineAmt}`);
    showToast(`Added ₹${fineAmt} late fee to ${inv.invoice_no}`);
  };

  const handleSaveExpense = (e) => {
    e.preventDefault();
    setExpenses((prev) => [
      {
        ...expForm,
        id: `EXP-${Date.now()}`,
        tenant_id: activeTenantId,
        voucher_no: `VCH-${Date.now().toString().slice(-4)}`,
        submitted_by: currentUser?.name || 'Staff',
        status: canManage ? 'APPROVED' : 'PENDING',
      },
      ...prev,
    ]);
    logActivity('Accounting', 'Recorded Expense', `${expForm.title} (₹${expForm.amount})`);
    showSuccess('Expense Recorded', canManage ? 'Added to Profit & Loss ledger.' : 'Submitted for Accountant approval.');
    setViewMode('LIST');
  };

  const handleSaveStructure = (e) => {
    e.preventDefault();
    setFeeStructures((prev) => [
      { ...structForm, id: `FS-${Date.now()}`, tenant_id: activeTenantId, amount: Number(structForm.amount) },
      ...prev,
    ]);
    showSuccess('Fee Structure Saved', `${structForm.fee_head} added.`);
    setViewMode('LIST');
  };

  const handleDeleteStructure = async (fs) => {
    const ok = await confirmAction({
      title: `Delete ${fs.fee_head}?`,
      text: 'This fee structure template will be removed.',
      confirmButtonText: 'Yes, Delete',
      confirmButtonColor: '#ef4444',
    });
    if (!ok) return;
    setFeeStructures((prev) => prev.filter((item) => item.id !== fs.id));
    showToast('Fee structure deleted', 'warning');
  };

  const applyStructureToBulk = (fs) => {
    setBulkForm({
      program_id: fs.program_id,
      division_id: '',
      fee_head: fs.fee_head,
      amount: fs.amount,
      due_date: fs.due_day || '2026-12-20',
      skip_existing: true,
    });
    setViewMode('BULK');
  };

  const sendFeeReminder = (invList) => {
    const targets = Array.isArray(invList) ? invList : [invList];
    const validTargets = targets.filter((f) => Number(f.amount || 0) > Number(f.paid_amount || 0));
    if (validTargets.length === 0) return;
    const previewLines = validTargets.slice(0, 2).map((inv) => {
      const stu = tenantStudents.find((s) => s.id === inv.student_id);
      const due = Math.max(0, Number(inv.amount) - Number(inv.paid_amount));
      return `${stu?.parent_name || 'Parent'}: Pending ₹${due.toLocaleString('en-IN')}`;
    });
    logActivity('Fees', 'Dispatched Due Reminders', `${validTargets.length} personalized reminder(s)`);
    showSuccess(
      'Personalized Fee Reminders Sent',
      `${validTargets.length} reminder(s) sent (${previewLines.join(' | ')}${validTargets.length > 2 ? ' ...' : ''}).`
    );
  };

  const openPayScreen = (inv) => {
    const balance = Math.max(0, Number(inv.amount) - Number(inv.paid_amount));
    setPayTarget(inv);
    setPayForm({
      pay_amount: balance,
      payment_mode: 'UPI',
      payment_date: new Date().toISOString().slice(0, 10),
      transaction_ref: `TXN-${Date.now().toString().slice(-6)}`,
      remarks: 'Fee installment payment',
    });
    setViewMode('PAY');
  };

  const handleCollectPayment = (e) => {
    e.preventDefault();
    const balance = Math.max(0, Number(payTarget.amount) - Number(payTarget.paid_amount));
    const payAmt = Number(payForm.pay_amount);

    if (payAmt <= 0 || payAmt > balance) {
      showError('Invalid Amount', `Please enter an amount between ₹1 and ₹${balance.toLocaleString('en-IN')}.`);
      return;
    }

    const newPaidTotal = Number(payTarget.paid_amount) + payAmt;
    const isFullyPaid = newPaidTotal >= Number(payTarget.amount);

    setFees((prev) =>
      prev.map((f) =>
        f.id === payTarget.id
          ? {
              ...f,
              paid_amount: newPaidTotal,
              status_code: isFullyPaid ? 'PAID' : 'PARTIAL',
              payment_mode: payForm.payment_mode,
            }
          : f
      )
    );

    const newReceipt = {
      id: `RCP-${Date.now()}`,
      tenant_id: activeTenantId,
      receipt_no: `RCPT-${Date.now().toString().slice(-6)}`,
      invoice_id: payTarget.id,
      invoice_no: payTarget.invoice_no,
      student_id: payTarget.student_id,
      fee_head: payTarget.fee_head,
      paid_amount: payAmt,
      payment_date: payForm.payment_date,
      payment_mode: payForm.payment_mode,
      transaction_ref: payForm.transaction_ref || '-',
      collected_by: currentUser?.name || 'Accounts',
      remarks: payForm.remarks || '-',
    };

    setFeeReceipts((prev) => [newReceipt, ...prev]);
    setActiveReceipt(newReceipt);
    showSuccess('Payment Collected & Receipt Generated', `Receipt ${newReceipt.receipt_no} created.`);
    setViewMode('RECEIPT');
  };

  const openLatestReceiptForInvoice = (inv) => {
    const match = feeReceipts.find((r) => r.invoice_id === inv.id || r.invoice_no === inv.invoice_no);
    if (match) {
      setActiveReceipt(match);
      setViewMode('RECEIPT');
    } else {
      showError('No Receipt Found', 'No payment receipt has been recorded for this invoice yet.');
    }
  };

  // FULL-PAGE ADD SCHOOL EXPENSE / REIMBURSEMENT
  if (viewMode === 'EXPENSE') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Finance
            </button>
            <h2 className="erp-card-title">Add School Expense &amp; Reimbursement Bill</h2>
          </div>
          <button type="submit" form="exp-form" className="erp-btn-primary">
            <Save size={15} /> Save Expense
          </button>
        </div>
        <form id="exp-form" onSubmit={handleSaveExpense} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Expense Title *</label><input className="erp-form-input" required value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} placeholder="e.g. Science Lab Equipment or Diesel" /></div>
          <div className="erp-form-group"><label className="erp-form-label">Category *</label><SearchableSelect options={[{ value: 'Transport Fuel', label: 'Transport Fuel' }, { value: 'Utilities', label: 'Utilities' }, { value: 'Maintenance', label: 'Maintenance' }, { value: 'Teacher Reimbursement', label: 'Teacher Reimbursement' }, { value: 'Postal & Courier', label: 'Postal & Courier' }]} value={expForm.category} onChange={(val) => setExpForm({ ...expForm, category: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Vendor Name</label><input className="erp-form-input" value={expForm.vendor} onChange={(e) => setExpForm({ ...expForm, vendor: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Amount (₹) *</label><input type="number" min={1} className="erp-form-input" required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Expense Date *</label><input type="date" className="erp-form-input" required value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Bill Voucher Ref</label><input className="erp-form-input" value={expForm.bill_ref} onChange={(e) => setExpForm({ ...expForm, bill_ref: e.target.value })} placeholder="bill_scan.pdf" /></div>
        </form>
      </div>
    );
  }

  // FULL-PAGE CREATE FEE STRUCTURE
  if (viewMode === 'STRUCTURE') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Fees
            </button>
            <h2 className="erp-card-title">Add Class Fee Structure</h2>
          </div>
          <button type="submit" form="fee-struct-form" className="erp-btn-primary">
            <Save size={15} /> Save Structure
          </button>
        </div>
        <form id="fee-struct-form" onSubmit={handleSaveStructure} className="erp-form-grid">
          <div className="erp-form-group">
            <label className="erp-form-label">{programLabel} *</label>
            <SearchableSelect options={tenantPrograms.map((p) => ({ value: p.id, label: p.name }))} value={structForm.program_id} onChange={(val) => setStructForm({ ...structForm, program_id: val })} />
          </div>
          <div className="erp-form-group"><label className="erp-form-label">Fee Head *</label><input className="erp-form-input" required value={structForm.fee_head} onChange={(e) => setStructForm({ ...structForm, fee_head: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Amount (₹) *</label><input type="number" min={1} className="erp-form-input" required value={structForm.amount} onChange={(e) => setStructForm({ ...structForm, amount: Number(e.target.value) })} /></div>
          <div className="erp-form-group">
            <label className="erp-form-label">Frequency *</label>
            <SearchableSelect options={[{ value: 'Monthly', label: 'Monthly' }, { value: 'Term', label: 'Term' }, { value: 'Semester', label: 'Semester' }, { value: 'Annual', label: 'Annual' }]} value={structForm.frequency} onChange={(val) => setStructForm({ ...structForm, frequency: val })} />
          </div>
          <div className="erp-form-group"><label className="erp-form-label">Default Due Date *</label><input type="date" className="erp-form-input" required value={structForm.due_day} onChange={(e) => setStructForm({ ...structForm, due_day: e.target.value })} /></div>
        </form>
      </div>
    );
  }

  // FULL-PAGE BULK CLASS FEE GENERATION
  if (viewMode === 'BULK') {
    const bulkTargets = tenantStudents.filter(
      (s) =>
        (!bulkForm.program_id || s.program_id === bulkForm.program_id) &&
        (!bulkForm.division_id || s.division_id === bulkForm.division_id)
    );
    const availableDivs = tenantDivisions.filter((d) => !bulkForm.program_id || d.program_id === bulkForm.program_id);
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Fees
            </button>
            <h2 className="erp-card-title">Bulk Generate Class Invoices</h2>
          </div>
          <button type="submit" form="bulk-fee-form" className="erp-btn-primary">
            <Layers size={15} /> Generate for {bulkTargets.length} Student(s)
          </button>
        </div>

        <form id="bulk-fee-form" onSubmit={handleBulkGenerate} className="erp-form-grid">
          <div className="erp-form-group">
            <label className="erp-form-label">{programLabel}</label>
            <SearchableSelect
              options={[{ value: '', label: `All ${programLabel}s` }, ...tenantPrograms.map((p) => ({ value: p.id, label: p.name }))]}
              value={bulkForm.program_id}
              onChange={(val) => setBulkForm({ ...bulkForm, program_id: val, division_id: '' })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">{divisionLabel}</label>
            <SearchableSelect
              options={[{ value: '', label: `All ${divisionLabel}s` }, ...availableDivs.map((d) => ({ value: d.id, label: d.name }))]}
              value={bulkForm.division_id}
              onChange={(val) => setBulkForm({ ...bulkForm, division_id: val })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Fee Head *</label>
            <input className="erp-form-input" required value={bulkForm.fee_head} onChange={(e) => setBulkForm({ ...bulkForm, fee_head: e.target.value })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Amount per Student (₹) *</label>
            <input type="number" min={1} className="erp-form-input" required value={bulkForm.amount} onChange={(e) => setBulkForm({ ...bulkForm, amount: Number(e.target.value) })} />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Due Date *</label>
            <input type="date" className="erp-form-input" required value={bulkForm.due_date} onChange={(e) => setBulkForm({ ...bulkForm, due_date: e.target.value })} />
          </div>
          <div className="erp-form-group" style={{ justifyContent: 'center' }}>
            <label className="erp-switch" style={{ marginTop: 18 }}>
              <input type="checkbox" checked={bulkForm.skip_existing} onChange={(e) => setBulkForm({ ...bulkForm, skip_existing: e.target.checked })} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>Skip students already billed for this Fee Head</span>
            </label>
          </div>
        </form>
      </div>
    );
  }

  // FULL-PAGE CREATE INVOICE
  if (viewMode === 'CREATE') {
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Fees
            </button>
            <h2 className="erp-card-title">Create Fee Invoice</h2>
          </div>
          <button type="submit" form="fee-full-form" className="erp-btn-primary">
            <Save size={15} /> Generate Invoice
          </button>
        </div>
        <form id="fee-full-form" onSubmit={handleSaveInvoice} className="erp-form-grid">
          <div className="erp-form-group"><label className="erp-form-label">Student *</label><SearchableSelect options={tenantStudents.map((s) => ({ value: s.id, label: s.full_name, sublabel: s.roll_no }))} value={form.student_id} onChange={(val) => setForm({ ...form, student_id: val })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Fee Head *</label><input className="erp-form-input" required value={form.fee_head} onChange={(e) => setForm({ ...form, fee_head: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Gross Amount (₹) *</label><input type="number" className="erp-form-input" required value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Concession Discount (₹)</label><input type="number" min={0} className="erp-form-input" value={form.discount_amount || 0} onChange={(e) => setForm({ ...form, discount_amount: Number(e.target.value) })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Due Date *</label><input type="date" className="erp-form-input" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
          <div className="erp-form-group"><label className="erp-form-label">Status</label><SearchableSelect options={feeStatuses} value={form.status_code} onChange={(val) => setForm({ ...form, status_code: val })} /></div>
        </form>
      </div>
    );
  }

  // FULL-PAGE COLLECT / PAY FEE INSTALLMENT
  if (viewMode === 'PAY' && payTarget) {
    const stu = tenantStudents.find((s) => s.id === payTarget.student_id);
    const balance = Math.max(0, Number(payTarget.amount) - Number(payTarget.paid_amount));
    return (
      <div className="erp-card">
        <div className="erp-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
              <ArrowLeft size={14} /> Back to Invoices
            </button>
            <h2 className="erp-card-title">
              Collect Fee &amp; Generate Receipt — {payTarget.invoice_no}
            </h2>
          </div>
          <button type="submit" form="pay-fee-form" className="erp-btn-primary">
            <Receipt size={15} /> Confirm Payment &amp; Print Receipt
          </button>
        </div>

        <div className="receipt-meta-grid">
          <div><strong>Student:</strong> {stu?.full_name} ({stu?.roll_no})</div>
          <div><strong>Fee Head:</strong> {payTarget.fee_head}</div>
          <div><strong>Invoice Total:</strong> ₹{Number(payTarget.amount).toLocaleString('en-IN')}</div>
          <div><strong>Already Paid:</strong> ₹{Number(payTarget.paid_amount).toLocaleString('en-IN')} • <strong style={{ color: '#ef4444' }}>Balance: ₹{balance.toLocaleString('en-IN')}</strong></div>
        </div>

        <form id="pay-fee-form" onSubmit={handleCollectPayment} className="erp-form-grid">
          <div className="erp-form-group">
            <label className="erp-form-label">Amount to Pay Now (₹) *</label>
            <input
              type="number"
              min={1}
              max={balance}
              className="erp-form-input"
              required
              value={payForm.pay_amount}
              onChange={(e) => setPayForm({ ...payForm, pay_amount: Number(e.target.value) })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Payment Mode *</label>
            <SearchableSelect
              options={PAYMENT_MODES}
              value={payForm.payment_mode}
              onChange={(val) => setPayForm({ ...payForm, payment_mode: val })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Payment Date *</label>
            <input
              type="date"
              className="erp-form-input"
              required
              value={payForm.payment_date}
              onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })}
            />
          </div>
          <div className="erp-form-group">
            <label className="erp-form-label">Transaction / UTR / Cheque Ref</label>
            <input
              className="erp-form-input"
              value={payForm.transaction_ref}
              onChange={(e) => setPayForm({ ...payForm, transaction_ref: e.target.value })}
            />
          </div>
          <div className="erp-form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="erp-form-label">Remarks</label>
            <input
              className="erp-form-input"
              value={payForm.remarks}
              onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })}
            />
          </div>
          {['UPI', 'Card', 'NetBanking'].includes(payForm.payment_mode) && (
            <div style={{ gridColumn: '1 / -1', padding: '12px 14px', borderRadius: 10, background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Tuition / Fee Principal:</span>
                <strong>₹{Number(payForm.pay_amount || 0).toLocaleString('en-IN')}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, color: '#0369a1' }}>
                <span>Application Service Charge ({activeInstitution?.service_charge_pct ?? 2}%):</span>
                <strong>₹{Math.round((Number(payForm.pay_amount || 0) * Number(activeInstitution?.service_charge_pct ?? 2)) / 100).toLocaleString('en-IN')}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, paddingTop: 6, borderTop: '1px dashed #7dd3fc', fontWeight: 800 }}>
                <span>Total Online Payable:</span>
                <span>₹{(Number(payForm.pay_amount || 0) + Math.round((Number(payForm.pay_amount || 0) * Number(activeInstitution?.service_charge_pct ?? 2)) / 100)).toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}
        </form>
      </div>
    );
  }

  // FULL-PAGE OFFICIAL PRINTABLE FEE RECEIPT
  if (viewMode === 'RECEIPT' && activeReceipt) {
    const stu = tenantStudents.find((s) => s.id === activeReceipt.student_id);
    const inv = fees.find((f) => f.id === activeReceipt.invoice_id || f.invoice_no === activeReceipt.invoice_no);
    const progName = programs.find((p) => p.id === stu?.program_id)?.name || '-';
    const divName = divisions.find((d) => d.id === stu?.division_id)?.name || '-';
    const remainingBalance = inv ? Math.max(0, Number(inv.amount) - Number(inv.paid_amount)) : 0;

    return (
      <div>
        <div className="erp-card no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => setViewMode('LIST')}>
            <ArrowLeft size={14} /> Back to Fees &amp; Receipts
          </button>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className={duplicateBadge ? 'erp-btn-primary erp-btn-sm' : 'erp-btn-secondary erp-btn-sm'} onClick={() => setDuplicateBadge((b) => !b)}>
              {duplicateBadge ? 'Duplicate Stamp ON' : 'Duplicate Copy'}
            </button>
            <button type="button" className="erp-btn-secondary erp-btn-sm" onClick={() => showSuccess('Receipt Emailed', `Sent ${activeReceipt.receipt_no} PDF copy to parent email.`)}>
              <Mail size={14} /> Email Receipt
            </button>
            <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print / Save PDF Receipt
            </button>
          </div>
        </div>

        <div className="receipt-sheet">
          <div className="receipt-header">
            <div>
              <h2 style={{ margin: 0, fontSize: 21, fontWeight: 800, color: '#0f172a' }}>
                {activeInstitution?.name}
              </h2>
              <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>
                {activeInstitution?.city}, {activeInstitution?.state} • {activeInstitution?.phone} • {activeInstitution?.email}
              </div>
              <div style={{ fontSize: 11.5, color: '#0284c7', fontWeight: 700, marginTop: 4 }}>
                OFFICIAL FEE PAYMENT RECEIPT {duplicateBadge ? '• DUPLICATE COPY' : ''}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: '#0284c7' }}>{activeReceipt.receipt_no}</div>
              <div style={{ fontSize: 12.5, color: '#475569' }}>Date: <strong>{activeReceipt.payment_date}</strong></div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Invoice: {activeReceipt.invoice_no}</div>
            </div>
          </div>

          <div className="receipt-meta-grid">
            <div><strong>Student Name:</strong> {stu?.full_name || activeReceipt.student_id}</div>
            <div><strong>Admission No:</strong> {stu?.admission_no || '-'}</div>
            <div><strong>{activeInstitution?.program_label || 'Class'}:</strong> {progName} ({divName})</div>
            <div><strong>Roll No:</strong> {stu?.roll_no || '-'}</div>
            <div><strong>Parent / Guardian:</strong> {stu?.parent_name || '-'}</div>
            <div><strong>Payment Mode:</strong> {activeReceipt.payment_mode} ({activeReceipt.transaction_ref})</div>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Particulars / Fee Head</th>
                  <th style={{ textAlign: 'right' }}>Invoice Amount</th>
                  <th style={{ textAlign: 'right' }}>Amount Paid (This Receipt)</th>
                  <th style={{ textAlign: 'right' }}>Balance Due</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>{activeReceipt.fee_head}</strong>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{activeReceipt.remarks}</div>
                  </td>
                  <td style={{ textAlign: 'right' }}>₹{Number(inv?.amount || activeReceipt.paid_amount).toLocaleString('en-IN')}</td>
                  <td style={{ textAlign: 'right', fontWeight: 800, color: '#059669', fontSize: 15 }}>
                    ₹{Number(activeReceipt.paid_amount).toLocaleString('en-IN')}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: remainingBalance > 0 ? '#ef4444' : '#059669' }}>
                    ₹{remainingBalance.toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 32, paddingTop: 16, borderTop: '1px dashed #cbd5e1', fontSize: 12.5 }}>
            <div style={{ color: '#64748b' }}>
              Collected By: <strong>{activeReceipt.collected_by}</strong>
              <div style={{ marginTop: 2 }}>This is a computer-generated receipt under Tenant ID {activeTenantId}.</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 700, color: '#0f172a' }}>Authorized Signatory</div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>{activeInstitution?.name}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-card">
      <div className="erp-card-header">
        <h2 className="erp-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CreditCard size={18} color="#0284c7" />
          Fees Management, Payments &amp; Receipts
        </h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="erp-btn-secondary" onClick={handleExportFees}>
            <Download size={15} /> Export Excel
          </button>
          {canManage && subTab === 'dues' && dueCount > 0 && (
            <button type="button" className="erp-btn-secondary" onClick={() => sendFeeReminder(filteredInvoices)}>
              <Bell size={15} /> Remind Defaulters
            </button>
          )}
          {canManage && (
            <button type="button" className="erp-btn-secondary" onClick={openBulkGenerate}>
              <Layers size={15} /> Bulk Class Fee
            </button>
          )}
        </div>
      </div>

      <div className="erp-tabs">
        <button
          type="button"
          className={`erp-tab-btn ${subTab === 'invoices' ? 'active' : ''}`}
          onClick={() => { setSubTab('invoices'); setPage(1); setSearch(''); }}
        >
          All Invoices ({filteredInvoices.length})
        </button>
        <button
          type="button"
          className={`erp-tab-btn ${subTab === 'dues' ? 'active' : ''}`}
          onClick={() => { setSubTab('dues'); setPage(1); setSearch(''); }}
        >
          Pending Dues ({dueCount})
        </button>
        <button
          type="button"
          className={`erp-tab-btn ${subTab === 'receipts' ? 'active' : ''}`}
          onClick={() => { setSubTab('receipts'); setPage(1); setSearch(''); }}
        >
          Payment Receipts ({filteredReceipts.length})
        </button>
        {canManage && (
          <button
            type="button"
            className={`erp-tab-btn ${subTab === 'structures' ? 'active' : ''}`}
            onClick={() => { setSubTab('structures'); setPage(1); setSearch(''); }}
          >
            Fee Structures ({filteredStructures.length})
          </button>
        )}
        {canExpenseAccess && (
          <button
            type="button"
            className={`erp-tab-btn ${subTab === 'expenses' ? 'active' : ''}`}
            onClick={() => { setSubTab('expenses'); setPage(1); setSearch(''); }}
          >
            Expenses &amp; P&amp;L ({filteredExpenses.length})
          </button>
        )}
      </div>

      {subTab === 'expenses' && (
        <div className="modern-kpi-grid" style={{ marginBottom: 16 }}>
          <div className="modern-kpi-card"><div className="kpi-title-text">Fee Income Collected</div><div className="kpi-value-text" style={{ color: '#059669' }}>₹{totalCollectedAll.toLocaleString('en-IN')}</div></div>
          <div className="modern-kpi-card"><div className="kpi-title-text">Approved Expenses</div><div className="kpi-value-text" style={{ color: '#ef4444' }}>₹{totalExpensesAll.toLocaleString('en-IN')}</div></div>
          <div className="modern-kpi-card"><div className="kpi-title-text">Paid Payroll</div><div className="kpi-value-text" style={{ color: '#f59e0b' }}>₹{totalPayrollPaid.toLocaleString('en-IN')}</div></div>
          <div className="modern-kpi-card"><div className="kpi-title-text">Net Profit &amp; Loss</div><div className="kpi-value-text" style={{ color: netBalance >= 0 ? '#0284c7' : '#ef4444' }}>₹{netBalance.toLocaleString('en-IN')}</div></div>
        </div>
      )}

      <DataToolbar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder={
          subTab === 'receipts'
            ? 'Search receipt no, invoice no, student...'
            : subTab === 'structures'
            ? 'Search fee structure, class, frequency...'
            : subTab === 'expenses'
            ? 'Search expense voucher, category, vendor...'
            : 'Search invoice no, student, fee head...'
        }
        statusOptions={subTab === 'invoices' || subTab === 'dues' ? feeStatuses : []}
        statusValue={statusFilter}
        onStatusChange={subTab === 'invoices' || subTab === 'dues' ? (val) => { setStatusFilter(val); setPage(1); } : undefined}
        actionLabel={
          subTab === 'expenses'
            ? 'Add Expense Bill'
            : canManage && subTab === 'structures'
            ? 'Add Fee Structure'
            : canManage && subTab !== 'receipts'
            ? 'Create Fee Invoice'
            : ''
        }
        onAction={
          subTab === 'expenses'
            ? () => {
                setExpForm({
                  title: '',
                  category: 'Utilities',
                  vendor: '',
                  amount: 1500,
                  date: new Date().toISOString().slice(0, 10),
                  reimbursement: currentUser?.role === 'TEACHER',
                  bill_ref: '',
                });
                setViewMode('EXPENSE');
              }
            : canManage && subTab === 'structures'
            ? () => {
                setStructForm({
                  program_id: tenantPrograms[0]?.id || '',
                  fee_head: 'Term Tuition Fee',
                  amount: 18500,
                  due_day: '2026-12-20',
                  frequency: 'Term',
                });
                setViewMode('STRUCTURE');
              }
            : canManage && subTab !== 'receipts'
            ? openCreateInvoice
            : null
        }
      />

      <div className="erp-table-responsive">
        <table className="erp-table">
          <thead>
            {subTab === 'expenses' ? (
              <tr>
                <th>Voucher</th>
                <th>Expense Title</th>
                <th>Category &amp; Vendor</th>
                <th>Date</th>
                <th>Submitted By</th>
                <th>Amount</th>
                <th>Status</th>
                {canManage && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            ) : subTab === 'structures' ? (
              <tr>
                <th>{programLabel}</th>
                <th>Fee Head</th>
                <th>Frequency</th>
                <th>Standard Amount</th>
                <th>Default Due Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            ) : subTab !== 'receipts' ? (
              <tr>
                <th>Invoice No</th>
                <th>Student</th>
                <th>Fee Head</th>
                <th>Due Date</th>
                <th>Amount</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            ) : (
              <tr>
                <th>Receipt No</th>
                <th>Date</th>
                <th>Invoice No</th>
                <th>Student</th>
                <th>Fee Head</th>
                <th>Mode</th>
                <th>Amount Paid</th>
                <th style={{ textAlign: 'right' }}>Receipt</th>
              </tr>
            )}
          </thead>
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr><td colSpan={9} className="erp-empty-cell">No records found.</td></tr>
            ) : subTab === 'expenses' ? (
              paginatedRows.map((ex) => (
                <tr key={ex.id}>
                  <td><code style={{ color: '#0284c7', fontWeight: 700 }}>{ex.voucher_no}</code></td>
                  <td><strong>{ex.title}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>Bill: {ex.bill_ref || '-'}</div></td>
                  <td>{ex.category}<div style={{ fontSize: 11.5, color: '#64748b' }}>{ex.vendor}</div></td>
                  <td>{ex.date}</td>
                  <td>{ex.submitted_by}</td>
                  <td><strong style={{ color: '#ef4444' }}>₹{Number(ex.amount).toLocaleString('en-IN')}</strong></td>
                  <td><span className={`erp-status-pill ${ex.status === 'APPROVED' ? 'pill-green' : 'pill-amber'}`}>{ex.status}</span></td>
                  {canManage && (
                    <td>
                      <div className="erp-actions-group">
                        {ex.status !== 'APPROVED' && (
                          <button
                            type="button"
                            className="erp-btn-primary erp-btn-sm"
                            onClick={() => {
                              setExpenses((prev) => prev.map((x) => (x.id === ex.id ? { ...x, status: 'APPROVED' } : x)));
                              showToast(`${ex.voucher_no} approved for P&L`);
                            }}
                          >
                            Approve
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            ) : subTab === 'structures' ? (
              paginatedRows.map((fs) => {
                const progName = tenantPrograms.find((p) => p.id === fs.program_id)?.name || '-';
                return (
                  <tr key={fs.id}>
                    <td><strong>{progName}</strong></td>
                    <td>{fs.fee_head}</td>
                    <td><span className="erp-status-pill pill-blue">{fs.frequency}</span></td>
                    <td><strong>₹{Number(fs.amount).toLocaleString('en-IN')}</strong></td>
                    <td>{fs.due_day}</td>
                    <td>
                      <div className="erp-actions-group">
                        <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => applyStructureToBulk(fs)}>
                          <Layers size={13} /> Bill Class
                        </button>
                        {canDelete && (
                          <button type="button" className="erp-btn-icon btn-delete" title="Delete Structure" onClick={() => handleDeleteStructure(fs)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : subTab !== 'receipts' ? (
              paginatedRows.map((inv) => {
                const stu = tenantStudents.find((s) => s.id === inv.student_id);
                const balance = Math.max(0, Number(inv.amount) - Number(inv.paid_amount));
                return (
                  <tr key={inv.id}>
                    <td><code style={{ fontWeight: 700, color: '#0284c7' }}>{inv.invoice_no}</code></td>
                    <td><strong>{stu?.full_name || inv.student_id}</strong></td>
                    <td>
                      <div>{inv.fee_head}</div>
                      {Number(inv.discount_amount || 0) > 0 && (
                        <div style={{ fontSize: 11, color: '#059669' }}>Concession: -₹{Number(inv.discount_amount).toLocaleString('en-IN')}</div>
                      )}
                    </td>
                    <td>{inv.due_date}</td>
                    <td><strong>₹{Number(inv.amount).toLocaleString('en-IN')}</strong></td>
                    <td style={{ color: '#059669', fontWeight: 600 }}>₹{Number(inv.paid_amount).toLocaleString('en-IN')}</td>
                    <td style={{ color: balance > 0 ? '#ef4444' : '#64748b', fontWeight: 600 }}>₹{balance.toLocaleString('en-IN')}</td>
                    <td><StatusBadge moduleKey="FEE" statusCode={inv.status_code} /></td>
                    <td>
                      <div className="erp-actions-group">
                        {Number(inv.paid_amount) > 0 && (
                          <button
                            type="button"
                            className="erp-btn-icon btn-view"
                            title="View Receipt"
                            onClick={() => openLatestReceiptForInvoice(inv)}
                          >
                            <Receipt size={14} />
                          </button>
                        )}
                        {canManage && balance > 0 && (
                          <button
                            type="button"
                            className="erp-btn-secondary erp-btn-sm"
                            title="Add ₹250 Late Fine"
                            onClick={() => applyLateFine(inv)}
                          >
                            +Fine
                          </button>
                        )}
                        {canManage && balance > 0 && (
                          <button
                            type="button"
                            className="erp-btn-icon btn-view"
                            title="Send Due Reminder"
                            onClick={() => sendFeeReminder(inv)}
                          >
                            <Bell size={14} />
                          </button>
                        )}
                        {balance > 0 && (
                          <button type="button" className="erp-btn-primary erp-btn-sm" onClick={() => openPayScreen(inv)}>
                            <IndianRupee size={13} /> {canManage ? 'Collect' : 'Pay Online'}
                          </button>
                        )}
                        {canManage && Number(inv.paid_amount) > 0 && (
                          <button type="button" className="erp-btn-secondary erp-btn-sm" title="Process Refund" onClick={() => handleRefundInvoice(inv)}>
                            <RotateCcw size={12} /> Refund
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" className="erp-btn-icon btn-delete" title="Delete Invoice" onClick={() => handleDeleteInvoice(inv)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              paginatedRows.map((rcp) => {
                const stu = tenantStudents.find((s) => s.id === rcp.student_id);
                return (
                  <tr key={rcp.id}>
                    <td><code style={{ fontWeight: 700, color: '#0284c7' }}>{rcp.receipt_no}</code></td>
                    <td>{rcp.payment_date}</td>
                    <td>{rcp.invoice_no}</td>
                    <td><strong>{stu?.full_name || rcp.student_id}</strong></td>
                    <td>{rcp.fee_head}</td>
                    <td><span className="erp-status-pill pill-blue">{rcp.payment_mode}</span></td>
                    <td style={{ color: '#059669', fontWeight: 700 }}>₹{Number(rcp.paid_amount).toLocaleString('en-IN')}</td>
                    <td>
                      <div className="erp-actions-group">
                        <button
                          type="button"
                          className="erp-btn-icon btn-view"
                          title="View & Print Receipt"
                          onClick={() => {
                            setActiveReceipt(rcp);
                            setViewMode('RECEIPT');
                          }}
                        >
                          <Eye size={14} />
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

      <Pagination currentPage={safePage} totalItems={activeList.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
    </div>
  );
}
