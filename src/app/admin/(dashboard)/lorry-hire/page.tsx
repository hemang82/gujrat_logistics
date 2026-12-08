'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, FileText, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import ListActions from '@/components/admin/ListActions';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { fetchLive, getCachedData } from '@/lib/liveCache';
import { toast } from 'sonner';

import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ThemeSelect } from '@/components/ui/theme-select';
import { Label } from '@/components/ui/label';
import { useUserStore } from '@/store/useUserStore';
import { BranchAutocomplete } from '@/components/ui/branch-autocomplete';
import { DatePicker } from '@/components/ui/date-picker';
import ExportLorryHire from '@/components/admin/ExportLorryHire';
import { formatDate } from '@/lib/dateUtils';
import { formatCurrency } from '@/lib/currencyUtils';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Loader2, Zap, X } from 'lucide-react';

// Basic Dialog components to avoid adding huge dependencies if not present. We can just build a simple modal.
function PaymentModal({ isOpen, onClose, onSubmit, voucher }: any) {
  const defaultAmount = voucher ? Math.max(0, (Number(voucher.totalAmount) || 0) - (Number(voucher.advanceAmount) || 0)) : '';
  const [amount, setAmount] = useState<string | number>('');
  
  useEffect(() => {
    setAmount(defaultAmount);
  }, [defaultAmount, isOpen]);

  if (!isOpen || !voucher) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Settle Balance Payment</h2>
          <p className="text-xs text-gray-500 mt-1">Lorry Hire Memo: <span className="font-semibold text-slate-700">{voucher.voucherNo}</span></p>
        </div>

        <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Total Freight:</span>
            <span className="font-semibold text-gray-800">{formatCurrency(voucher.totalAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Advance Paid:</span>
            <span className="font-semibold text-emerald-600">{formatCurrency(voucher.advanceAmount)}</span>
          </div>
          <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
            <span className="font-bold text-gray-800">Balance Remaining:</span>
            <span className="font-bold text-orange-600">{formatCurrency(defaultAmount)}</span>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-semibold text-slate-700">Amount Paying Now (₹)</Label>
          <Input 
            type="number" 
            value={amount} 
            onChange={(e) => setAmount(e.target.value)} 
            placeholder="0.00" 
            className="h-12 text-lg font-bold"
            autoFocus
          />
          <p className="text-[11px] text-gray-400">By default, the full balance amount is auto-filled.</p>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" onClick={onClose} className="h-10 px-4">Cancel</Button>
          <Button onClick={() => onSubmit(amount)} className="bg-brand-primary h-10 px-6 font-bold shadow-sm hover:shadow">Pay & Settle</Button>
        </div>
      </div>
    </div>
  );
}

export default function LorryHireList() {
  const user = useUserStore((state) => state.user);
  
  const canView = user?.role === 'superadmin' || user?.permissions?.challans?.canView !== false;
  const canCreate = user?.role !== 'superadmin' && user?.role !== 'logistic' && user?.permissions?.challans?.canAdd !== false;
  const canEdit = user?.role === 'superadmin' || user?.permissions?.challans?.canEdit !== false;
  const canDelete = user?.role === 'superadmin' || user?.permissions?.challans?.canDelete !== false;
  const isLogisticAdmin = user?.role === 'superadmin' || user?.role === 'logistic';

  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [branches, setBranches] = useState<any[]>([]);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  
    const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<any>(null);

  
  const handleOpenPayment = (voucher: any) => {
    setSelectedVoucher(voucher);
    setPayModalOpen(true);
  };

  // Fetch branches for logistic admin filter
  useEffect(() => {
    if (user && (user.role === 'logistic' || user.role === 'superadmin')) {
      fetch('/api/admin/branches?limit=1000')
        .then(res => res.json())
        .then(data => setBranches(data.branches || []))
        .catch(err => console.error('Failed to fetch branches', err));
    }
  }, [user]);

  const fetchVouchers = async () => {
    const url = `/api/admin/lorry-hire?search=${encodeURIComponent(searchTerm)}&status=${encodeURIComponent(statusFilter)}&date=${encodeURIComponent(dateFilter)}&branch=${encodeURIComponent(branchFilter)}&page=${page}&limit=${limit}`;
    const cached = getCachedData<any>(url);
    if (cached) {
      setVouchers(cached.lorryHires || []);
      setTotalPages(cached.totalPages || 1);
      setTotalCount(cached.totalCount || 0);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const data = await fetchLive<any>(url);
      setVouchers(data.lorryHires || []);
      setTotalPages(data.totalPages || 1);
      setTotalCount(data.totalCount || 0);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!searchTerm) {
      fetchVouchers();
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      fetchVouchers();
    }, 350);
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, statusFilter, branchFilter, dateFilter, page, limit]);

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; voucherNo: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = (id: string, voucherNo: string) => {
    setDeleteTarget({ id, voucherNo });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/lorry-hire/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success('Voucher deleted successfully');
      setDeleteTarget(null);
      fetchVouchers();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSettlePayment = async (amount: string) => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    
    try {
      const res = await fetch(`/api/admin/lorry-hire/${selectedVoucher._id}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: Number(amount) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      toast.success('Payment recorded successfully!');
      setPayModalOpen(false);
      setSelectedVoucher(null);
      fetchVouchers();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="w-full pb-6">
      <PaymentModal 
        isOpen={payModalOpen} 
        onClose={() => { setPayModalOpen(false); setSelectedVoucher(null); }} 
        onSubmit={handleSettlePayment}
        voucher={selectedVoucher}
      />
            
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-visible py-0 gap-0">
        {/* Line 1: Unified Title & Primary Actions */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight truncate">Lorry Hire Vouchers</h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">Manage truck hire and freight payments</p>
          </div>
          <div className="flex items-center gap-2 shrink-0 print:hidden">
            <ExportLorryHire search={searchTerm} status={statusFilter} date={dateFilter} />
            {canCreate && (
              <Link href="/admin/lorry-hire/new">
                <Button className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center justify-center gap-1.5 transition-all">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Voucher</span>
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2">
            <span className="text-xs font-medium text-slate-500 hidden lg:inline-block">
              Showing <span className="font-semibold text-slate-700">{vouchers.length}</span> of <span className="font-semibold text-slate-700">{totalCount}</span> Vouchers
            </span>
            
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <div className="relative w-full sm:w-[220px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
                <Input 
                  value={searchTerm} 
                  onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }} 
                  placeholder="Search Voucher No, Truck..." 
                  className="pl-8 pr-3 h-8 bg-white rounded-[6px] border border-[#64748b59] focus-visible:ring-2 focus-visible:ring-brand-primary/20 text-xs w-full"
                />
              </div>
              {isLogisticAdmin && (
                <div className="w-full sm:w-36 relative z-[60]">
                  <BranchAutocomplete
                    name="branch"
                    value={branchFilter}
                    onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }}
                    options={[
                      { label: 'All Branches', value: '' },
                      ...branches.map(b => ({ label: b.name, value: b._id }))
                    ]}
                    placeholder="All Branches"
                    className="!rounded-[6px] !h-8 text-xs"
                  />
                </div>
              )}
              <div className="w-full sm:w-40 relative z-10">
                <DatePicker 
                  value={dateFilter} 
                  onChange={(val) => { setDateFilter(val); setPage(1); }} 
                  placeholder="Filter Date"
                  className="!rounded-[6px] !h-8 bg-white !border-[#64748b59] text-xs px-2.5"
                />
              </div>
              <div className="w-full sm:w-32 relative z-20">
                <ThemeSelect
                  name="statusFilter"
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  options={[
                    { label: 'All Statuses', value: '' },
                    { label: 'Pending', value: 'pending' },
                    { label: 'Completed', value: 'completed' }
                  ]}
                  placeholder="All Statuses"
                  className="!rounded-[6px] !h-8 bg-white !border-[#64748b59] text-xs px-2.5"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15">
                <th className="py-2 px-1.5 xl:px-2.5 w-10 text-center">Sr.</th>
                <th className="py-2 px-1.5 xl:px-2.5">Voucher No</th>
                <th className="py-2 px-1.5 xl:px-2.5">Date</th>
                <th className="py-2 px-1.5 xl:px-2.5">Truck No</th>
                <th className="py-2 px-1.5 xl:px-2.5">Route</th>
                <th className="py-2 px-1.5 xl:px-2.5 text-right">Total</th>
                <th className="py-2 px-1.5 xl:px-2.5 text-right">Advance</th>
                <th className="py-2 px-1.5 xl:px-2.5 text-right">Balance</th>
                <th className="py-2 px-1.5 xl:px-2.5 text-center">Status</th>
                <th className="py-2 px-1.5 xl:px-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-6 h-6 border-2 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-sm font-medium">Loading vouchers...</span>
                    </div>
                  </td>
                </tr>
              ) : vouchers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-16 text-center text-slate-500">
                    <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-base font-semibold text-slate-900">No Vouchers Found</p>
                    <p className="text-sm mt-1 text-slate-500">Create a new lorry hire voucher to get started.</p>
                  </td>
                </tr>
              ) : (
                vouchers.map((v: any, index: number) => (
                  <tr key={v._id} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 group">
                    <td className="py-1.5 px-1.5 xl:px-2.5 text-center font-medium text-xs text-slate-600 tabular-nums">{(page - 1) * limit + index + 1}</td>
                    <td className="py-1.5 px-1.5 xl:px-2.5 font-semibold text-brand-primary uppercase">
                      <Link href={`/admin/lorry-hire/${v._id}`} className="hover:underline">
                        {v.voucherNo}
                      </Link>
                    </td>
                    <td className="py-1.5 px-1.5 xl:px-2.5 text-slate-700 font-medium tabular-nums">
                      {formatDate(v.date)}
                    </td>
                    <td className="py-1.5 px-1.5 xl:px-2.5 font-semibold text-slate-900">
                      {v.truckNo?.vehicleNumber || 'N/A'}
                    </td>
                    <td className="py-1.5 px-1.5 xl:px-2.5 text-slate-700 font-medium capitalize max-w-[110px] xl:max-w-[150px] truncate">
                      <span className="text-slate-700">{v.fromBranch?.name || 'N/A'}</span>
                      <span className="mx-1 text-slate-400">➔</span>
                      <span>
                        {(() => {
                          if (v.challans && v.challans.length > 0) {
                            const dests = v.challans.map((c: any) => c.memoDestinationBranch?.name).filter(Boolean);
                            const uniqueDests = Array.from(new Set(dests));
                            if (uniqueDests.length > 0) return uniqueDests.join(', ');
                          }
                          return v.toBranch?.name || 'N/A';
                        })()}
                      </span>
                    </td>
                    <td className="py-1.5 px-1.5 xl:px-2.5 font-semibold text-slate-900 text-right tabular-nums">
                      {formatCurrency(v.totalAmount)}
                    </td>
                    <td className="py-1.5 px-1.5 xl:px-2.5 font-semibold text-emerald-600 text-right tabular-nums">
                      {formatCurrency(v.advanceAmount)}
                    </td>
                    <td className="py-1.5 px-1.5 xl:px-2.5 font-semibold text-orange-600 text-right tabular-nums">
                      {formatCurrency(v.balanceAmount)}
                    </td>
                    <td className="py-2 px-3.5 text-center">
                      <StatusBadge status={v.status} />
                    </td>
                    <td className="py-2 px-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                                                    {v.status !== 'completed' && (
                            <Button 
                              onClick={() => handleOpenPayment(v)} 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 px-2 text-brand-primary hover:text-brand-primary-dark hover:bg-brand-primary/10 border border-brand-primary/20 text-xs font-bold" 
                              title="Settle Payment"
                            >
                              Pay Balance
                            </Button>
                          )}
                          <ListActions
                            id={v._id}
                            moduleName="lorry-hire"
                            viewUrl={`/admin/lorry-hire/${v._id}`}
                            editUrl={`/admin/lorry-hire/${v._id}/edit`}
                            printUrl={`/api/admin/lorry-hire/${v._id}/pdf`}
                            printInNewTab={false}
                            onDeleted={fetchVouchers}
                            hideEdit={!canEdit}
                            hideDelete={!canDelete}
                          />
                        </div>
                      </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 || totalCount > 10 ? (
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-100 bg-white gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500 font-medium">
                Showing page {page} of {totalPages} ({totalCount} total)
              </span>
              <div className="flex items-center gap-1.5 border-l border-gray-200 pl-3">
                <span className="text-xs text-gray-500 font-medium">Rows:</span>
                <select 
                  value={limit}
                  onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                  className="h-8 rounded-md border-gray-200 text-xs px-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-primary"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
            
            <div className="flex gap-1.5">
              <Button 
                onClick={() => setPage(p => Math.max(1, p - 1))} 
                disabled={page === 1}
                variant="outline" 
                className="h-9 px-3 rounded-[8px] border border-[#64748b59]"
              >
                <ChevronLeft className="w-4 h-4 mr-0.5" /> Previous
              </Button>
              <Button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
                disabled={page === totalPages || totalPages === 0}
                variant="outline" 
                className="h-9 px-3 rounded-[8px] border border-[#64748b59]"
              >
                Next <ChevronRight className="w-4 h-4 ml-0.5" />
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Lorry Hire Voucher"
        description={`Are you sure you want to delete Lorry Hire voucher ${deleteTarget?.voucherNo}? This action cannot be undone.`}
        confirmText="Delete Voucher"
        variant="danger"
        isLoading={isDeleting}
        closeOnConfirm={false}
      />
      
    </div>
  );
}





