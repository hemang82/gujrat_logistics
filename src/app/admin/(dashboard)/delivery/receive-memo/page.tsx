'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Download, CheckCircle, Truck, PackageCheck, Check, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { formatDate } from '@/lib/dateUtils';

export default function ReceiveMemoPage() {
  const [challans, setChallans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Confirm Dialog State
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
    variant: 'primary' | 'success' | 'danger';
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {},
    variant: 'primary'
  });

  const fetchChallans = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/delivery/receive-memo?search=${encodeURIComponent(searchTerm)}&page=${page}&limit=${limit}&_t=${Date.now()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch');
      setChallans(data.challans || []);
      setTotalPages(data.totalPages || 1);
      setTotalCount(data.totalCount || 0);
      setSelectedIds([]); // Reset selection on page change
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchChallans();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, page, limit]);

  const executeReceive = async (id: string, challanNumber: string) => {
    try {
      const res = await fetch(`/api/admin/delivery/receive-memo/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'receive' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      toast.success(`Memo ${challanNumber} received successfully!`);
      fetchChallans();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleReceive = (id: string, challanNumber: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Receive Memo',
      description: `Are you sure you want to Receive Memo: CH-${challanNumber}? This will mark all its LRs as ready for delivery.`,
      variant: 'success',
      onConfirm: () => executeReceive(id, challanNumber)
    });
  };

  const executeBulkReceive = async () => {
    try {
      const res = await fetch(`/api/admin/delivery/receive-memo/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challanIds: selectedIds })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      toast.success(data.message || 'Memos received successfully!');
      fetchChallans();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleBulkReceive = () => {
    if (selectedIds.length === 0) return;
    setConfirmDialog({
      isOpen: true,
      title: 'Bulk Receive Memos',
      description: `Are you sure you want to receive ${selectedIds.length} selected memos?`,
      variant: 'success',
      onConfirm: () => executeBulkReceive()
    });
  };

  const toggleSelectAll = () => {
    const receivableIds = challans.filter(ch => ch.status === 'in_transit').map(ch => ch._id);
    if (receivableIds.length > 0 && selectedIds.length === receivableIds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(receivableIds);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        {/* Line 1: Unified Title & Primary Actions */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Receive Memo</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">Accept incoming trucks and mark their LRs as ready for delivery</p>
          </div>
          {selectedIds.length > 0 && (
            <Button 
              onClick={handleBulkReceive}
              className="bg-brand-primary hover:bg-brand-primary-dark text-white font-semibold h-9 px-4 rounded-lg text-xs shadow-none flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
            >
              <CheckCircle className="w-4 h-4" />
              Receive Selected ({selectedIds.length})
            </Button>
          )}
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
          <span className="text-xs font-medium text-slate-500 hidden sm:inline-block">
            Showing <span className="font-semibold text-slate-700">{challans.length}</span> Incoming Memos
          </span>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <Input 
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              placeholder="Search Memo No, Truck No, or Driver..."
              className="pl-8 bg-white border-slate-300/80 focus-visible:ring-brand-primary h-8 text-xs rounded-[6px]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                <th className="py-2.5 px-3.5 w-12 text-center">
                  <div 
                    onClick={toggleSelectAll}
                    className={`w-4 h-4 mx-auto rounded flex items-center justify-center cursor-pointer transition-colors border ${challans.length > 0 && selectedIds.length === challans.length ? 'bg-brand-primary border-brand-primary' : 'bg-white border-slate-300 hover:border-brand-primary'}`}
                  >
                    {challans.length > 0 && selectedIds.length === challans.length && <Check className="w-3 h-3 text-white stroke-[3]" />}
                  </div>
                </th>
                <th className="py-2.5 px-3 w-12 text-center">Sr.</th>
                <th className="py-2.5 px-3.5">Memo No</th>
                <th className="py-2.5 px-3.5">Date</th>
                <th className="py-2.5 px-3.5">Truck Details</th>
                <th className="py-2.5 px-3.5">Route</th>
                <th className="py-2.5 px-3.5 text-center">LRs</th>
                <th className="py-2.5 px-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-6 h-6 border-2 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                      <span>Loading incoming memos...</span>
                    </div>
                  </td>
                </tr>
              ) : challans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-16 text-center text-slate-500">
                    <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-base font-semibold text-slate-900">No Incoming Memos</p>
                    <p className="text-sm mt-1">All dispatched trucks have been received.</p>
                  </td>
                </tr>
              ) : (
                challans.map((ch, idx) => (
                  <tr key={ch._id} className={`odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 ${selectedIds.includes(ch._id) ? '!bg-brand-primary/5' : ''}`}>
                    <td className="py-2.5 px-3.5 text-center">
                      {ch.status === 'in_transit' ? (
                        <div 
                          onClick={() => toggleSelect(ch._id)}
                          className={`w-4 h-4 mx-auto rounded flex items-center justify-center cursor-pointer transition-colors border ${selectedIds.includes(ch._id) ? 'bg-brand-primary border-brand-primary' : 'bg-white border-slate-300 hover:border-brand-primary'}`}
                        >
                          {selectedIds.includes(ch._id) && <Check className="w-3 h-3 text-white stroke-[3]" />}
                        </div>
                      ) : (
                        <span className="text-slate-300 text-xs" title="Waiting for Lorry Hire">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-500 font-medium tabular-nums">
                      {(page - 1) * limit + idx + 1}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <Link
                        href={`/admin/challans/${ch._id}`}
                        className="font-semibold text-brand-primary bg-brand-primary/5 px-2 py-0.5 rounded-md border border-brand-primary/15 hover:underline inline-block"
                      >
                        CH-{ch.challanNumber}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3.5 text-slate-700 font-medium tabular-nums">
                      {formatDate(ch.challanDate)}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <span className="font-semibold text-slate-900">{ch.truckNo?.vehicleNumber || 'N/A'}</span>
                      <span className="text-xs text-slate-500 ml-1.5">({ch.driverName?.name || 'Unknown'})</span>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 capitalize">
                        <span className="truncate max-w-[100px]">{ch.branch?.name || 'N/A'}</span>
                        <span className="text-slate-400">➔</span>
                        <span className="truncate max-w-[100px] text-brand-primary font-semibold">{ch.memoDestinationBranch?.name || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-center">
                      <span className="inline-flex items-center justify-center bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded-full text-xs tabular-nums">
                        {ch.bookings?.length || 0}
                      </span>
                    </td>
                    <td className="py-2 px-3.5 text-right">
                      {ch.status === 'in_transit' ? (
                        <Button 
                          onClick={() => handleReceive(ch._id, ch.challanNumber)}
                          className="bg-brand-primary hover:bg-brand-primary-dark text-white shadow-none font-semibold h-7.5 px-3 rounded-lg inline-flex items-center gap-1.5 text-xs transition-all"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Receive
                        </Button>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold"
                          title="Lorry Hire is pending. Receive will unlock once the truck is marked In Transit."
                        >
                          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          Awaiting Lorry Hire
                        </span>
                      )}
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
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        description={confirmDialog.description}
        variant={confirmDialog.variant}
        confirmText="Confirm Receive"
      />
    </div>
  );
}


