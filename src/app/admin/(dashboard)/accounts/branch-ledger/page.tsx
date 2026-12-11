'use client';

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { formatCurrency } from '@/lib/currencyUtils';
import { 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Wallet,
  Calendar as CalendarIcon,
  Search,
  Filter,
  Plus,
  IndianRupee,
  Download,
  Printer,
  Building2,
  Clock,
  CheckCircle2,
  Receipt,
  FileSpreadsheet,
  AlertCircle,
  AlertTriangle
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ThemeSelect } from '@/components/ui/theme-select';
import { useUserStore } from '@/store/useUserStore';
import { toast } from 'sonner';

export default function BranchLedgerPage() {
  const user = useUserStore(state => state.user);
  const isAdmin = user?.role === 'superadmin' || user?.role === 'admin' || user?.role === 'logistic';
  
  const [filterMode, setFilterMode] = useState<'single' | 'month' | 'all'>('single');
  const [date, setDate] = useState<Date>(new Date());
  const [selectedMonth, setSelectedMonth] = useState<string>(() => format(new Date(), 'yyyy-MM'));
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'credit' | 'debit'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const limit = 15;
  const [selectedBranch, setSelectedBranch] = useState<string>(user?.branch || '');
  const [branches, setBranches] = useState<any[]>([]);
  
  const [ledgerData, setLedgerData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Voucher Modal State
  const [isVoucherOpen, setIsVoucherOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [voucherForm, setVoucherForm] = useState({
    type: 'debit',
    amount: '',
    description: ''
  });

  useEffect(() => {
    if (user?.branch && !selectedBranch) {
      setSelectedBranch(user.branch);
    }
  }, [user, selectedBranch]);

  useEffect(() => {
    if (isAdmin) {
      fetch('/api/admin/branches?limit=100')
        .then(res => res.json())
        .then(data => {
          setBranches(data.branches || data || []);
        });
    }
  }, [isAdmin]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [filterMode, date, selectedMonth, startDate, endDate, typeFilter, selectedBranch]);

  useEffect(() => {
    fetchLedger();
  }, [filterMode, date, selectedMonth, startDate, endDate, typeFilter, debouncedSearch, page, selectedBranch]);

  const buildQueryParams = (extra?: Record<string, string>) => {
    const branchId = String(selectedBranch || (!isAdmin ? user?.branch : '') || '');
    const params = new URLSearchParams({
      branchId,
      mode: filterMode,
      type: typeFilter,
      page: String(page),
      limit: String(limit),
    });
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (filterMode === 'single') {
      params.set('date', format(date, 'yyyy-MM-dd'));
    } else if (filterMode === 'month') {
      params.set('month', selectedMonth);
    } else if (filterMode === 'all') {
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
    }
    if (extra) {
      Object.entries(extra).forEach(([k, v]) => params.set(k, v));
    }
    return params;
  };

  const fetchLedger = async () => {
    const branchId = selectedBranch || (!isAdmin ? user?.branch : '');
    if (!branchId) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      const params = buildQueryParams();
      const res = await fetch(`/api/admin/accounts/branch-ledger?${params.toString()}`);
      const data = await res.json();
      
      if (res.ok) {
        setLedgerData(data);
      }
    } catch (error) {
      console.error('Error fetching ledger:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoucherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherForm.amount || Number(voucherForm.amount) <= 0) {
      toast.error('Amount must be greater than 0');
      return;
    }
    if (!voucherForm.description.trim()) {
      toast.error('Please enter Description');
      return;
    }

    try {
      setIsSaving(true);
      const res = await fetch('/api/admin/accounts/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: date.toISOString(),
          branchId: selectedBranch || user?.branch,
          ...voucherForm
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success('Voucher added successfully');
      setIsVoucherOpen(false);
      setVoucherForm({ type: 'debit', amount: '', description: '' });
      fetchLedger(); // Refresh
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const fetchExportData = async () => {
    const branchId = selectedBranch || (!isAdmin ? user?.branch : '');
    if (!branchId) return null;
    const params = buildQueryParams({ exportAll: 'true' });
    const res = await fetch(`/api/admin/accounts/branch-ledger?${params.toString()}`);
    const full = await res.json();
    if (!res.ok || !full?.transactions?.length) return null;

    const headers = ['Date', 'Type', 'Amount', 'Description', 'Balance After'];
    const rows = full.transactions.map((t: any) => [
      format(new Date(t.date), 'dd/MM/yyyy hh:mm a'),
      t.type.toUpperCase(),
      t.amount,
      t.description,
      t.balanceAfter
    ]);

    rows.push(['', '', '', 'Opening Balance', full.openingBalance]);
    rows.push(['', '', '', 'Total In', full.totalIn]);
    rows.push(['', '', '', 'Total Out', full.totalOut]);
    rows.push(['', '', '', 'Closing Balance', full.closingBalance]);

    return { headers, rows };
  };

  const exportToExcel = async () => {
    const data = await fetchExportData();
    if (!data) {
      toast.error('No data available to export');
      return;
    }
    
    const { exportToStyledExcel } = await import('@/lib/exportUtils');
    await exportToStyledExcel('Branch_Ledger', data.headers, data.rows);
  };

  const exportToPDF = async () => {
    const data = await fetchExportData();
    if (!data) {
      toast.error('No data available to export');
      return;
    }
    
    const { exportToStyledPDF } = await import('@/lib/exportUtils');
    exportToStyledPDF(
      `Branch Cash Ledger - ${filterMode === 'month' ? selectedMonth : filterMode === 'all' ? 'All History' : format(date, 'dd/MM/yyyy')}`, 
      'Branch_Ledger', 
      data.headers, 
      data.rows
    );
  };

  const getReferenceTypeBadge = (type: string) => {
    switch (type) {
      case 'Booking':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">Paid LR</span>;
      case 'CashCollection':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Delivery Collection</span>;
      case 'LorryHire':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">Lorry Hire</span>;
      case 'Expense':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">Expense</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">Manual Voucher</span>;
    }
  };

  const activeBranchName = ledgerData?.branchName || user?.branchName || (branches.find(b => b._id === selectedBranch)?.name) || 'Branch';

  return (
    <div className="w-full pb-8 space-y-5">
      {/* Header & Controls Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-white px-5 py-2.5 rounded-xl shadow-none border border-slate-300/90 gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <Wallet className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Branch Cash Ledger</span>
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-brand-primary border border-emerald-200/80">
              <Building2 className="w-3 h-3" />
              {activeBranchName}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5">Daily Day-Book (Rojmel) &amp; Live Cash in Hand Register</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto print:hidden">
          {isAdmin && (
            <div className="w-44 sm:w-48 cursor-pointer">
              <ThemeSelect 
                name="branch"
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                options={branches.map(b => ({ value: b._id, label: `${b.name} (${b.code})` }))}
                placeholder="Select Branch"
                className="h-8 bg-white border-slate-300/80 rounded-[6px] text-xs cursor-pointer shadow-none"
              />
            </div>
          )}

          <Button 
            onClick={exportToPDF}
            variant="outline"
            className="h-8 px-3 rounded-lg border-slate-300/80 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-none whitespace-nowrap"
            title="Download PDF"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5 text-rose-500" />
            PDF
          </Button>

          <Button 
            onClick={exportToExcel}
            variant="outline"
            className="h-8 px-3 rounded-lg border-slate-300/80 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-none whitespace-nowrap"
            title="Export Excel"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
            EXCEL
          </Button>
          
          <Button 
            onClick={() => setIsVoucherOpen(true)}
            className="h-8 px-3.5 rounded-lg bg-brand-primary hover:bg-brand-primary-dark text-white font-semibold text-xs shadow-none whitespace-nowrap transition-all flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Voucher
          </Button>
        </div>
      </div>

      {/* Fixed-Left Tabs + Right-Side Dynamic Filter Bar */}
      <div className="bg-white border border-slate-300/90 rounded-xl px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5 print:hidden">
        {/* Left: Fixed Mode Tabs (Single Day | Month Wise | All Dates) */}
        <div className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-[6px] p-0.5 h-9 shrink-0 self-start md:self-auto">
          {(
            [
              { id: 'single', label: 'Single Day' },
              { id: 'month', label: 'Month Wise' },
              { id: 'all', label: 'All Dates' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setFilterMode(m.id);
                if (m.id === 'month') {
                  setSelectedMonth(format(new Date(), 'yyyy-MM'));
                } else if (m.id === 'all') {
                  setStartDate('');
                  setEndDate('');
                }
              }}
              className={`px-3 h-7 rounded-[4px] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filterMode === m.id
                  ? 'bg-white text-brand-primary shadow-2xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Right: Conditional Date / Month Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 md:ml-auto">
          {filterMode === 'all' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="w-36">
                <DatePicker
                  value={startDate}
                  onChange={(d) => setStartDate(d || '')}
                  placeholder="From Date"
                  className="h-8 border-slate-300/80 rounded-[6px] text-xs font-medium shadow-none"
                />
              </div>
              <span className="text-xs font-semibold text-slate-400">to</span>
              <div className="w-36">
                <DatePicker
                  value={endDate}
                  onChange={(d) => setEndDate(d || '')}
                  placeholder="To Date"
                  className="h-8 border-slate-300/80 rounded-[6px] text-xs font-medium shadow-none"
                />
              </div>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="h-8 px-2.5 text-xs font-semibold text-slate-600 hover:text-rose-600 border border-slate-200 rounded-[6px] hover:bg-rose-50 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {filterMode === 'month' && (
            <div className="w-44 sm:w-48">
              <DatePicker
                pickerType="month"
                value={selectedMonth}
                onChange={(m) => {
                  if (m) setSelectedMonth(m);
                }}
                placeholder="Select Month"
                className="h-8 border-slate-300/80 rounded-[6px] text-xs font-semibold shadow-none"
              />
            </div>
          )}

          {filterMode === 'single' && (
            <div className="w-40">
              <DatePicker 
                value={format(date, 'yyyy-MM-dd')}
                onChange={(newDate) => {
                  if (newDate) {
                    const parts = newDate.split('-');
                    if (parts.length === 3) {
                      setDate(new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
                    } else {
                      setDate(new Date(newDate));
                    }
                  }
                }}
                className="h-8 border-slate-300/80 rounded-[6px] text-xs font-medium shadow-none"
              />
            </div>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="border border-slate-300/90 shadow-none rounded-xl bg-white py-0 gap-0">
                <CardContent className="p-4 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-slate-200/80 animate-pulse shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                    <div className="h-6 w-28 bg-slate-200/80 rounded animate-pulse" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
            <div className="bg-slate-50/70 border-b border-slate-200 py-3 px-5">
              <div className="h-4 w-48 bg-slate-200 rounded animate-pulse" />
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 font-semibold uppercase text-[11px] tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15">
                  <th className="py-2.5 px-3 w-14 text-center">Sr.</th>
                  <th className="py-2.5 px-3.5">Time</th>
                  <th className="py-2.5 px-3.5">Type</th>
                  <th className="py-2.5 px-3.5">Description (Vigat)</th>
                  <th className="py-2.5 px-3.5 text-right">Cash In (+)</th>
                  <th className="py-2.5 px-3.5 text-right">Cash Out (-)</th>
                  <th className="py-2.5 px-3.5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                    <td className="py-2.5 px-3 text-center"><div className="h-3.5 w-5 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                    <td className="py-2.5 px-3.5"><div className="h-3.5 w-16 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-2.5 px-3.5"><div className="h-5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-2.5 px-3.5"><div className="h-3.5 w-48 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-16 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                    <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-16 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                    <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-20 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      ) : ledgerData ? (
        <>
          {/* 4 Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Opening Balance Card */}
            <Card className="border border-slate-300/90 shadow-none bg-white rounded-xl overflow-hidden py-0 gap-0">
              <CardContent className="p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-700 shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Opening Balance</p>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-800 truncate tabular-nums">{formatCurrency(ledgerData.openingBalance)}</h3>
                  <span className="text-[11px] text-slate-400">
                    {filterMode === 'single'
                      ? 'Previous day closing'
                      : filterMode === 'month'
                      ? 'Previous month closing'
                      : 'Period opening'}
                  </span>
                </div>
              </CardContent>
            </Card>
            
            {/* Cash In Card */}
            <Card className="border border-slate-300/90 shadow-none bg-white rounded-xl overflow-hidden py-0 gap-0">
              <CardContent className="p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                  <ArrowDownCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Total Cash In</p>
                  <h3 className="text-lg sm:text-xl font-bold text-emerald-600 truncate tabular-nums">+{formatCurrency(ledgerData.totalIn)}</h3>
                  <span className="text-[11px] text-emerald-600/80">Paid LR &amp; Collections</span>
                </div>
              </CardContent>
            </Card>

            {/* Cash Out Card */}
            <Card className="border border-slate-300/90 shadow-none bg-white rounded-xl overflow-hidden py-0 gap-0">
              <CardContent className="p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                  <ArrowUpCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">Total Cash Out</p>
                  <h3 className="text-lg sm:text-xl font-bold text-rose-600 truncate tabular-nums">-{formatCurrency(ledgerData.totalOut)}</h3>
                  <span className="text-[11px] text-rose-600/80">Advances &amp; Expenses</span>
                </div>
              </CardContent>
            </Card>

            {/* Closing Balance (Flagship Highlight Card) */}
            <Card className={`border shadow-none rounded-xl overflow-hidden py-0 gap-0 ${
              (ledgerData.closingBalance || 0) < 0
                ? 'border-rose-300 bg-rose-50/40'
                : 'border-emerald-300 bg-emerald-50/40'
            }`}>
              <CardContent className="p-4 flex items-center gap-3.5">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  (ledgerData.closingBalance || 0) < 0 ? 'bg-rose-600 text-white' : 'bg-brand-primary text-white'
                }`}>
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className={`text-[11px] font-semibold uppercase tracking-wider ${
                    (ledgerData.closingBalance || 0) < 0 ? 'text-rose-700' : 'text-brand-primary'
                  }`}>Closing Balance</p>
                  <h3 className={`text-lg sm:text-xl font-bold truncate tabular-nums ${
                    (ledgerData.closingBalance || 0) < 0 ? 'text-rose-600' : 'text-brand-primary'
                  }`}>{formatCurrency(ledgerData.closingBalance)}</h3>
                  <span className={`text-[11px] font-semibold flex items-center gap-1 ${
                    (ledgerData.closingBalance || 0) < 0 ? 'text-rose-700' : 'text-emerald-700'
                  }`}>
                    {(ledgerData.closingBalance || 0) < 0 ? (
                      <>
                        <AlertTriangle className="w-3 h-3 text-rose-600 inline" /> Deficit Balance
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 inline" /> Cash in Hand
                      </>
                    )}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Transactions Register Table (Fast Server-Paginated 15/page) */}
          {(() => {
            const txns = ledgerData.transactions || [];
            const pag = ledgerData.pagination || { page: 1, limit, totalCount: txns.length, totalPages: 1 };
            const totalCount = pag.totalCount || 0;
            const totalPages = pag.totalPages || 1;
            const startIdx = totalCount === 0 ? 0 : (pag.page - 1) * pag.limit + 1;
            const endIdx = Math.min(totalCount, pag.page * pag.limit);

            return (
              <Card className="border border-slate-300/90 shadow-none rounded-xl overflow-hidden bg-white py-0 gap-0">
                <CardHeader className="bg-slate-50/70 border-b border-slate-200 py-2.5 px-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-brand-primary" />
                    <CardTitle className="text-sm font-semibold text-slate-800">
                      {filterMode === 'all'
                        ? startDate || endDate
                          ? `Cash Ledger • ${startDate || '...'} to ${endDate || '...'}`
                          : 'All Cash Ledger History (Date-wise)'
                        : filterMode === 'month'
                        ? `Monthly Ledger • ${selectedMonth}`
                        : `Daily Transactions • ${format(date, 'dd MMMM yyyy')}`}
                    </CardTitle>
                    <span className="text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md tabular-nums">
                      {totalCount} Entries
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-52">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search LR, Invoice, Vigat..."
                        className="h-8 pl-8 text-xs bg-white border-slate-300/80 rounded-[6px]"
                      />
                    </div>
                    <div className="w-36">
                      <ThemeSelect
                        name="typeFilter"
                        value={typeFilter}
                        onChange={(e: any) => setTypeFilter(e.target.value)}
                        options={[
                          { value: 'all', label: 'All (In & Out)' },
                          { value: 'credit', label: 'Cash In (+)' },
                          { value: 'debit', label: 'Cash Out (-)' },
                        ]}
                        className="h-8 text-xs bg-white border-slate-300/80 rounded-[6px]"
                      />
                    </div>
                  </div>
                </CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-brand-primary/[0.06] text-slate-800 font-semibold text-xs border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                        <th className="py-2 px-2.5 w-12 text-center">Sr.</th>
                        <th className="py-2 px-3">Date &amp; Time</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Description (Vigat)</th>
                        <th className="py-2 px-3 text-right">Cash In (+)</th>
                        <th className="py-2 px-3 text-right">Cash Out (-)</th>
                        <th className="py-2 px-3 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 text-[13px]">
                      {txns.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-6 py-12 text-center">
                            <div className="flex flex-col items-center justify-center max-w-sm mx-auto text-slate-400">
                              <Receipt className="w-10 h-10 text-slate-300 mb-2.5" />
                              <p className="text-sm font-semibold text-slate-700">No Transactions Found</p>
                              <p className="text-xs text-slate-500 mt-0.5">No cash inflows or outflows matched your filter.</p>
                              <Button 
                                onClick={() => setIsVoucherOpen(true)}
                                size="sm"
                                className="mt-3.5 h-8 px-3 rounded-lg bg-brand-primary hover:bg-brand-primary-dark text-white font-semibold text-xs shadow-none"
                              >
                                <Plus className="w-3.5 h-3.5 mr-1" /> Add Voucher
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        txns.map((txn: any, idx: number) => (
                          <tr key={txn._id} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60">
                            <td className="py-1.5 px-2.5 text-center text-slate-500 font-medium tabular-nums">
                              {(pag.page - 1) * pag.limit + idx + 1}
                            </td>
                            <td className="py-1.5 px-3 whitespace-nowrap text-xs font-medium text-slate-600 tabular-nums">
                              <div className="flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{format(new Date(txn.date), 'dd/MM/yyyy • hh:mm a')}</span>
                              </div>
                            </td>
                            <td className="py-1.5 px-3 whitespace-nowrap">
                              {getReferenceTypeBadge(txn.referenceType)}
                            </td>
                            <td className="py-1.5 px-3 text-slate-800 font-medium">
                              {txn.description}
                            </td>
                            <td className="py-1.5 px-3 text-right font-semibold text-emerald-600 whitespace-nowrap tabular-nums">
                              {txn.type === 'credit' ? `+${formatCurrency(txn.amount)}` : '—'}
                            </td>
                            <td className="py-1.5 px-3 text-right font-semibold text-rose-600 whitespace-nowrap tabular-nums">
                              {txn.type === 'debit' ? `-${formatCurrency(txn.amount)}` : '—'}
                            </td>
                            <td className="py-1.5 px-3 text-right font-semibold text-slate-900 whitespace-nowrap bg-slate-50/30 tabular-nums">
                              {formatCurrency(txn.balanceAfter)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Bar */}
                {totalPages > 1 && (
                  <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium tabular-nums">
                      Showing <strong className="text-slate-800">{startIdx}–{endIdx}</strong> of <strong className="text-slate-800">{totalCount}</strong> entries
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pag.page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="h-7 px-2.5 text-xs font-semibold rounded-[5px] border-slate-300 bg-white cursor-pointer disabled:opacity-40"
                      >
                        Prev
                      </Button>
                      <span className="px-2 font-semibold text-slate-700 tabular-nums">
                        Page {pag.page} / {totalPages}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pag.page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="h-7 px-2.5 text-xs font-semibold rounded-[5px] border-slate-300 bg-white cursor-pointer disabled:opacity-40"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })()}
        </>
      ) : (
        <div className="h-64 flex flex-col items-center justify-center text-center bg-white rounded-xl border border-slate-300/90 p-6">
          <Wallet className="w-10 h-10 text-slate-300 mb-2.5" />
          <h3 className="text-sm font-semibold text-slate-800">No Branch Selected</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-0.5">Please select a branch from the dropdown above to view its cash ledger and transactions.</p>
        </div>
      )}

      {/* Add Manual Voucher Modal */}
      <Dialog open={isVoucherOpen} onOpenChange={setIsVoucherOpen}>
        <DialogContent className="sm:max-w-[490px] rounded-[8px] p-0 border border-slate-200/90 bg-white shadow-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200/80 bg-white flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[6px] bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <DialogTitle className="text-sm font-bold text-slate-900 leading-tight">
                  Add Cash Voucher
                </DialogTitle>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {activeBranchName} • Instant Rojmel Entry
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleVoucherSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const target = e.target as HTMLElement;
                if (target.tagName !== 'TEXTAREA' && (target as HTMLButtonElement).type !== 'submit') {
                  e.preventDefault();
                }
              }
            }}
            className="p-5 space-y-4"
          >
            {/* Clean SaaS Segmented Control */}
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-[6px] border border-slate-200/80 gap-1">
              <button
                type="button"
                onClick={() => setVoucherForm(prev => ({ ...prev, type: 'debit' }))}
                className={`h-9 rounded-[5px] text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  voucherForm.type === 'debit'
                    ? 'bg-white text-rose-600 shadow-2xs border border-rose-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                Cash Out (Expense)
              </button>

              <button
                type="button"
                onClick={() => setVoucherForm(prev => ({ ...prev, type: 'credit' }))}
                className={`h-9 rounded-[5px] text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  voucherForm.type === 'credit'
                    ? 'bg-white text-emerald-700 shadow-2xs border border-emerald-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowDownCircle className="w-3.5 h-3.5" />
                Cash In (Deposit)
              </button>
            </div>

            {/* Amount + Live Balance Impact Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6 space-y-1">
                <Label className="booking-field-label font-semibold text-slate-800">
                  Amount (₹) <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <Input 
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={voucherForm.amount}
                    onChange={(e) => setVoucherForm(prev => ({ ...prev, amount: e.target.value }))}
                    className="pl-8 h-10 border-slate-300/85 rounded-[5px] font-bold text-slate-900 text-sm tabular-nums"
                    placeholder="0.00"
                    autoFocus
                  />
                </div>
              </div>

              {(() => {
                const currentBal = Number(ledgerData?.closingBalance) || 0;
                const amt = Number(voucherForm.amount) || 0;
                const projected = voucherForm.type === 'credit' ? currentBal + amt : currentBal - amt;
                return (
                  <div className="sm:col-span-6 h-10 px-3 rounded-[5px] bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] font-medium text-slate-500 block leading-none">Current</span>
                      <span className="font-bold text-slate-700 tabular-nums leading-tight">{formatCurrency(currentBal)}</span>
                    </div>
                    <span className="text-slate-300">→</span>
                    <div className="text-right">
                      <span className="text-[10px] font-medium text-slate-500 block leading-none">New Balance</span>
                      <span className={`font-bold tabular-nums leading-tight ${projected < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {formatCurrency(projected)}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Quick Tag Chips + Description */}
            <div className="space-y-1.5">
              <Label className="booking-field-label font-semibold text-slate-800">
                Description <span className="text-red-500">*</span>
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {(voucherForm.type === 'debit'
                  ? ['Hamali', 'Diesel', 'Driver Advance']
                  : ['Owner Deposit', 'Cash Received', 'Advance Refund']
                ).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setVoucherForm(prev => ({ ...prev, description: tag }))}
                    className={`px-2.5 py-1 rounded-[5px] text-[11px] font-medium border transition-colors cursor-pointer ${
                      voucherForm.description === tag
                        ? 'bg-brand-primary/10 border-brand-primary text-brand-primary font-semibold'
                        : 'bg-slate-50/80 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <Textarea 
                required
                value={voucherForm.description}
                onChange={(e) => setVoucherForm(prev => ({ ...prev, description: e.target.value }))}
                className="min-h-[68px] border-slate-300/85 rounded-[5px] resize-none text-sm"
                placeholder="Enter voucher remarks..."
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsVoucherOpen(false)}
                className="h-9 px-4 rounded-[5px] border-slate-300 text-slate-700 font-semibold text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSaving} 
                className={`h-9 px-5 rounded-[5px] text-white font-semibold text-xs cursor-pointer ${
                  voucherForm.type === 'credit'
                    ? 'bg-brand-primary hover:bg-brand-primary-dark'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isSaving
                  ? 'Saving...'
                  : voucherForm.type === 'credit'
                  ? 'Save Cash In'
                  : 'Save Cash Out'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
