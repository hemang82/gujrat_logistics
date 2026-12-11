'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { ThemeSelect } from '@/components/ui/theme-select';
import { useUserStore } from '@/store/useUserStore';
import { toast } from 'sonner';
import { 
  Search, 
  Printer, 
  Download, 
  RefreshCw, 
  FileText, 
  IndianRupee, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Filter,
  X,
  Eye,
  Edit,
  Plus,
  Package,
  Scale
} from 'lucide-react';
import { exportToStyledExcel, exportToStyledPDF } from '@/lib/exportUtils';
import InvoiceQuickPayButton from '@/components/admin/InvoiceQuickPayButton';
import { formatDate } from '@/lib/dateUtils';
import Link from 'next/link';

export default function InvoiceReportPage() {
  const { user } = useUserStore();

  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({
    totalInvoices: 0,
    grandBilledAmount: 0,
    grandPaidAmount: 0,
    grandDueAmount: 0,
    grandGstAmount: 0
  });

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const firstDayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  const [startDate, setStartDate] = useState(firstDayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [party, setParty] = useState('all');
  const [parties, setParties] = useState<any[]>([]);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const limit = 15;
  const [pagination, setPagination] = useState({ page: 1, limit: 15, totalCount: 0, totalPages: 1 });

  const buildReportParams = (extra?: Record<string, string>) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (party && party !== 'all') params.set('party', party);
    if (status && status !== 'all') params.set('status', status);
    if (search.trim()) params.set('search', search.trim());
    if (extra) Object.entries(extra).forEach(([k, v]) => params.set(k, v));
    return params;
  };

  const fetchReport = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/reports/invoice?${buildReportParams().toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to fetch invoice report');

      setData(json.records || []);
      setKpis(json.kpis || {});
      if (Array.isArray(json.parties)) setParties(json.parties);
      if (json.pagination) setPagination(json.pagination);
    } catch (err: any) {
      toast.error(err.message || 'Error loading invoice report');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, party, status]);

  useEffect(() => {
    fetchReport();
  }, [startDate, endDate, party, status, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (page !== 1) {
      setPage(1);
    } else {
      fetchReport();
    }
  };

  const fetchAllRecordsForExport = async () => {
    const res = await fetch(`/api/admin/reports/invoice?${buildReportParams({ exportAll: 'true' }).toString()}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Export failed');
    return json.records || [];
  };

  const handleExportExcel = async () => {
    if (data.length === 0) {
      toast.error('No records to export');
      return;
    }
    setIsExporting(true);
    try {
      const allRecords = await fetchAllRecordsForExport();
      const headers = [
        'Invoice No', 'Date', 'Customer Name', 'Phone', 'GSTIN', 
        'LR Count', 'Basic Freight (₹)', 'GST (₹)', 'Grand Total (₹)', 
        'Amount Paid (₹)', 'Amount Due (₹)', 'Status'
      ];
      const rows = allRecords.map((r: any) => [
        r.invoiceNumber,
        formatDate(r.invoiceDate),
        r.clientName,
        r.clientPhone,
        r.clientGst,
        r.lrCount,
        r.totalFreight,
        r.totalGst,
        r.grandTotal,
        r.amountPaid,
        r.isCurrentMonth && r.displayStatus !== 'paid' ? 'Current Month' : r.amountDue,
        (r.displayLabel || r.status || '').toUpperCase()
      ]);

      await exportToStyledExcel('Invoice_Billing_Report', headers, rows);
      toast.success('Excel exported successfully');
    } catch (err: any) {
      toast.error('Excel export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    if (data.length === 0) {
      toast.error('No records to export');
      return;
    }
    setIsExporting(true);
    try {
      const allRecords = await fetchAllRecordsForExport();
      const headers = [
        'Invoice No', 'Date', 'Customer', 'LRs', 'Billed (₹)', 
        'Paid (₹)', 'Due Balance (₹)', 'Status'
      ];
      const rows = allRecords.map((r: any) => [
        r.invoiceNumber,
        formatDate(r.invoiceDate),
        r.clientName.substring(0, 16),
        r.lrCount,
        `₹${r.grandTotal}`,
        `₹${r.amountPaid}`,
        r.isCurrentMonth && r.displayStatus !== 'paid' ? 'Current Month' : `₹${r.amountDue}`,
        (r.displayLabel || r.status || '').toUpperCase()
      ]);

      exportToStyledPDF(
        `Invoice & Billing Report (${startDate} to ${endDate})`,
        'Invoice_Billing_Report',
        headers,
        rows,
        { fontSize: 8 }
      );
      toast.success('PDF generated successfully');
    } catch (err: any) {
      toast.error('PDF export failed');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="w-full pb-8 space-y-4">
      {/* Top Title Bar */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center bg-white px-4 py-2.5 rounded-xl shadow-xs border border-gray-100 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 bg-brand-primary rounded-full inline-block"></span>
            <h1 className="text-base sm:text-lg font-semibold text-gray-800 tracking-tight">
              Manage Booking & Invoices (TBB)
            </h1>
          </div>
          <p className="text-[11px] text-gray-500 pl-3.5">
            Credit client billing ledger, invoice generator, and party ledger collections
          </p>
        </div>

        {/* Party & Status Filters + Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
          <div className="w-full sm:w-52 relative z-30">
            <ThemeSelect
              name="party"
              value={party}
              onChange={(e) => setParty(e.target.value)}
              placeholder="All Clients"
              options={[
                { label: 'All Clients', value: 'all' },
                ...parties.map((p: any) => ({
                  label: p.name,
                  value: p.name,
                })),
              ]}
              className="!rounded-lg !h-9 bg-white !border-brand-primary/35 hover:!border-brand-primary text-xs font-semibold text-slate-800 px-3 shadow-none w-full"
              contentClassName="min-w-[240px]"
            />
          </div>

          <div className="w-full sm:w-44 relative z-30">
            <ThemeSelect
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              placeholder="All Invoices"
              options={[
                { label: 'All Invoices', value: 'all' },
                { label: 'Running (Current)', value: 'running' },
                { label: 'Unpaid (Due)', value: 'unpaid' },
                { label: 'Partially Paid', value: 'partial' },
                { label: 'Fully Paid', value: 'paid' },
              ]}
              className="!rounded-lg !h-9 bg-white !border-brand-primary/35 hover:!border-brand-primary text-xs font-semibold text-slate-800 px-3 shadow-none w-full"
              contentClassName="min-w-[190px]"
            />
          </div>

          <Button
            onClick={handleExportPDF}
            disabled={isExporting || isLoading}
            variant="outline"
            className="h-9 px-3 rounded-lg text-xs font-semibold shadow-none border-slate-300/80 text-gray-700 bg-white hover:bg-gray-50 flex items-center justify-center gap-1.5 transition-all"
          >
            <Printer className="w-4 h-4 text-rose-500" />
            PDF
          </Button>

          <Button
            onClick={handleExportExcel}
            disabled={isExporting || isLoading}
            variant="outline"
            className="h-9 px-3 rounded-lg text-xs font-semibold shadow-none border-slate-300/80 text-gray-700 bg-white hover:bg-gray-50 flex items-center justify-center gap-1.5 transition-all"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            Excel
          </Button>

          <Button
            onClick={fetchReport}
            disabled={isLoading}
            variant="outline"
            className="h-9 w-9 p-0 rounded-lg text-gray-600 hover:text-brand-primary border-slate-300/80 shadow-none shrink-0 flex items-center justify-center"
            title="Refresh Report"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-brand-primary' : ''}`} />
          </Button>
        </div>
      </div>

      {/* KPI Cards Bar */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-300/90 rounded-xl p-3.5 shadow-none flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider truncate">Invoices Issued</p>
            <p className="text-lg font-semibold tabular-nums text-slate-800 leading-tight">
              {kpis.totalInvoices || 0}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-300/90 rounded-xl p-3.5 shadow-none flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center text-brand-primary shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider truncate">Packages / Weight</p>
            <p className="text-base font-semibold tabular-nums text-slate-800 leading-tight truncate">
              {(kpis.grandPkgs || 0).toLocaleString('en-IN')} <span className="text-[11px] font-medium text-gray-400">Pkgs • {(kpis.grandWeight || 0).toLocaleString('en-IN')} kg</span>
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-300/90 rounded-xl p-3.5 shadow-none flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider truncate">Total Billed (₹)</p>
            <p className="text-lg font-semibold tabular-nums text-slate-900 leading-tight">
              ₹{(kpis.grandBilledAmount || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-300/90 rounded-xl p-3.5 shadow-none flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider truncate">Received (₹)</p>
            <p className="text-lg font-semibold tabular-nums text-emerald-700 leading-tight">
              ₹{(kpis.grandPaidAmount || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-300/90 rounded-xl p-3.5 shadow-none flex items-center gap-3 col-span-2 md:col-span-1">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${(kpis.grandDueAmount || 0) > 0 ? 'bg-rose-50 border border-rose-100 text-rose-600' : 'bg-emerald-50 border border-emerald-100 text-emerald-600'}`}>
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider truncate">Past Due (₹)</p>
            <p className={`text-lg font-semibold tabular-nums leading-tight ${(kpis.grandDueAmount || 0) > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
              ₹{(kpis.grandDueAmount || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-visible py-0 gap-0">
        <div className="border-b border-gray-100 px-4 py-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Header Badge */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center text-brand-primary">
                <Filter className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Invoice & Billing Filters
                </h2>
                <p className="text-[11px] text-gray-500">
                  {data.length} {data.length === 1 ? 'invoice' : 'invoices'} found
                </p>
              </div>
            </div>

            {/* Filter Controls Row */}
            <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
              <div className="w-full sm:w-40 relative z-20">
                <DatePicker
                  value={startDate}
                  onChange={(val) => setStartDate(val || '')}
                  placeholder="From Date"
                  className="!rounded-lg !h-9 bg-white !border-slate-300/80 text-xs px-3 shadow-none"
                />
              </div>

              <div className="w-full sm:w-40 relative z-20">
                <DatePicker
                  value={endDate}
                  onChange={(val) => setEndDate(val || '')}
                  placeholder="To Date"
                  className="!rounded-lg !h-9 bg-white !border-slate-300/80 text-xs px-3 shadow-none"
                />
              </div>

              <div className="relative w-full sm:w-[240px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Invoice No, Client Name..."
                  className="pl-8.5 pr-8 h-9 bg-white rounded-lg border border-slate-300/80 focus-visible:ring-2 focus-visible:ring-brand-primary/20 text-xs w-full shadow-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => { setSearch(''); }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-rose-500 transition-colors p-0.5"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <Button
                type="submit"
                className="h-9 px-4 rounded-lg bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold shadow-none transition-all flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                Filter
              </Button>

              {(status !== 'all' || party !== 'all' || search || startDate !== firstDayStr || endDate !== todayStr) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setStatus('all');
                    setParty('all');
                    setSearch('');
                    setStartDate(firstDayStr);
                    setEndDate(todayStr);
                  }}
                  className="h-9 px-2.5 text-xs text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Reset filters"
                >
                  Reset
                </Button>
              )}
            </div>
          </form>
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 font-semibold border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap uppercase tracking-wider text-[11px]">
                  <th className="py-2.5 px-2.5 text-center w-10 border-r border-slate-200/90">#</th>
                  <th className="py-2.5 px-3 border-r border-slate-200/90">INVOICE NO.</th>
                  <th className="py-2.5 px-3 border-r border-slate-200/90">DATE</th>
                  <th className="py-2.5 px-3 border-r border-slate-200/90">PARTY NAME</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-slate-200/90">PKGS</th>
                  <th className="py-2.5 px-2.5 text-right border-r border-slate-200/90">WEIGHT (KG)</th>
                  <th className="py-2.5 px-3 text-right border-r border-slate-200/90">TOTAL (₹)</th>
                  <th className="py-2.5 px-3 text-right border-r border-slate-200/90">PAID (₹)</th>
                  <th className="py-2.5 px-3 text-right border-r border-slate-200/90">DUE / STATUS</th>
                  <th className="py-2.5 px-2.5 text-center">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {isLoading ? (
                  Array.from({ length: 7 }).map((_, sIdx) => (<tr key={sIdx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">{Array.from({ length: 10 }).map((__, cIdx) => (<td key={cIdx} className="py-2.5 px-3"><div className="h-3.5 w-full bg-slate-200/80 rounded animate-pulse" /></td>))}</tr>))
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-gray-400">
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <FileText className="w-9 h-9 text-gray-300" />
                        <p className="text-xs font-semibold text-gray-600">No Invoices Found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  data.map((r, idx) => (
                    <tr key={r._id} className="hover:bg-slate-50/70 transition-colors whitespace-nowrap">
                      <td className="py-2.5 px-2.5 text-center text-gray-400 font-medium border-r border-slate-100">
                        {(pagination.page - 1) * pagination.limit + idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-brand-primary border-r border-slate-100">
                        <Link href={`/admin/billing/${r._id}`} className="hover:underline font-mono">
                          {r.invoiceNumber}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 text-gray-600 border-r border-slate-100">
                        {formatDate(r.invoiceDate)}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-800 border-r border-slate-100 uppercase max-w-[190px] truncate" title={r.clientName}>
                        {r.clientName}
                      </td>
                      <td className="py-2.5 px-2.5 text-center border-r border-slate-100 font-medium text-slate-700">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-semibold">
                          {r.pkgs || r.lrCount || 0}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-medium text-slate-700 border-r border-slate-100 font-mono">
                        {(r.weight || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-slate-900 border-r border-slate-100 font-mono">
                        ₹{r.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-emerald-700 border-r border-slate-100 font-mono">
                        ₹{(r.amountPaid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right border-r border-slate-100">
                        {r.displayStatus === 'paid' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Paid
                          </span>
                        ) : r.isCurrentMonth ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                            {r.amountPaid > 0 ? 'Partial • Running' : 'Running'}
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="font-bold tabular-nums text-rose-600 font-mono text-xs">
                              ₹{(r.amountDue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${r.displayStatus === 'partial' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                              {r.displayStatus === 'partial' ? 'Partial' : 'Unpaid'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Link
                            href={`/admin/billing/${r._id}`}
                            className="p-1 text-slate-500 hover:text-brand-primary hover:bg-teal-50 rounded transition-colors"
                            title="View Invoice"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/admin/billing/${r._id}/edit`}
                            className="p-1 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                            title="Edit Invoice"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/admin/billing/${r._id}/print`}
                            target="_blank"
                            className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            title="Print / PDF Invoice"
                          >
                            <Printer className="w-4 h-4" />
                          </Link>
                          <InvoiceQuickPayButton
                            invoiceId={r._id}
                            invoiceNumber={r.invoiceNumber}
                            clientName={r.clientName}
                            grandTotal={Number(r.grandTotal) || 0}
                            amountPaid={Number(r.amountPaid) || 0}
                            status={r.status}
                            invoiceDate={r.invoiceDate}
                            variant="icon"
                            onSuccess={fetchReport}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {data.length > 0 && (
                <tfoot className="bg-slate-50 font-semibold tabular-nums text-slate-900 border-t-2 border-slate-200">
                  <tr>
                    <td colSpan={4} className="py-3 px-4 text-right uppercase tracking-wider border-r border-slate-200 text-xs">
                      PAGE SUMMARY:
                    </td>
                    <td className="py-3 px-2.5 text-center font-semibold tabular-nums border-r border-slate-200">
                      {(kpis.grandPkgs || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-2.5 text-right font-semibold tabular-nums border-r border-slate-200 font-mono">
                      {(kpis.grandWeight || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} Kg
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums text-slate-900 border-r border-slate-200 font-mono">
                      ₹{data.reduce((s, r) => s + (Number(r.grandTotal) || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums text-emerald-700 border-r border-slate-200 font-mono">
                      ₹{data.reduce((s, r) => s + (Number(r.amountPaid) || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums text-rose-600 border-r border-slate-200 font-mono">
                      ₹{data.reduce((s, r) => s + (Number(r.amountDue) || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-2.5 text-center"></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium tabular-nums">
                Showing <strong className="text-slate-800">{(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.totalCount, pagination.page * pagination.limit)}</strong> of <strong className="text-slate-800">{pagination.totalCount}</strong> invoices
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-7 px-2.5 text-xs font-semibold rounded-[5px] border-slate-300 bg-white cursor-pointer disabled:opacity-40"
                >
                  Prev
                </Button>
                <span className="px-2 font-semibold text-slate-700 tabular-nums">
                  Page {pagination.page} / {pagination.totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className="h-7 px-2.5 text-xs font-semibold rounded-[5px] border-slate-300 bg-white cursor-pointer disabled:opacity-40"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
