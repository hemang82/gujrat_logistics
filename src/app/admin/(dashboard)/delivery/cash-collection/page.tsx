'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, MapPin, Handshake, Info, CreditCard, Banknote, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { formatDate } from '@/lib/dateUtils';
import { formatCurrency } from '@/lib/currencyUtils';
import { fetchLive, getCachedData } from '@/lib/liveCache';

export default function CashCollectionPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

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

  const fetchBookings = async () => {
    const url = `/api/admin/delivery/cash-collection?search=${encodeURIComponent(searchTerm)}&page=${page}&limit=${limit}`;
    const cached = getCachedData<any>(url);
    if (cached) {
      setBookings(cached.bookings || []);
      setTotalPages(cached.totalPages || 1);
      setTotalCount(cached.totalCount || 0);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const data = await fetchLive<any>(url);
      setBookings(data.bookings || []);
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
      fetchBookings();
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      fetchBookings();
    }, 350);
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, page, limit]);

  const executeCollectCash = async (id: string, lrNumber: string) => {
    try {
      const res = await fetch(`/api/admin/delivery/cash-collection/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'collect_cash' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      toast.success(`Cash collected for LR-${lrNumber}!`);
      fetchBookings();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCollectCash = (id: string, lrNumber: string, amount: number) => {
    const formattedAmount = formatCurrency(amount || 0, { decimals: 0 });
    setConfirmDialog({
      isOpen: true,
      title: 'Collect Cash',
      description: `Confirm collecting ${formattedAmount} for LR-${lrNumber}?`,
      variant: 'success',
      onConfirm: () => executeCollectCash(id, lrNumber)
    });
  };

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        {/* Line 1: Unified Title */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <Banknote className="w-4 h-4 text-orange-600 shrink-0" />
              <span>Cash Collection</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">Collect cash for 'To Pay' LRs that have been delivered</p>
          </div>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
          <span className="text-xs font-medium text-slate-500 hidden sm:inline-block">
            Showing <span className="font-semibold text-slate-700">{bookings.length}</span> Pending Collections
          </span>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <Input 
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              placeholder="Search LR No, Consignee Name..."
              className="pl-8 bg-white border-slate-300/80 focus-visible:ring-brand-primary h-8 text-xs rounded-[6px]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                <th className="py-2.5 px-3 w-12 text-center">Sr.</th>
                <th className="py-2.5 px-3.5">LR Details</th>
                <th className="py-2.5 px-3.5">Consignee</th>
                <th className="py-2.5 px-3.5">Delivery Date</th>
                <th className="py-2.5 px-3.5">Pending Amount</th>
                <th className="py-2.5 px-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-6 h-6 border-2 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                      <span>Loading pending collections...</span>
                    </div>
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-16 text-center text-slate-500">
                    <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-base font-semibold text-slate-900">No Pending Collections</p>
                    <p className="text-sm mt-1">All 'To Pay' deliveries have been settled.</p>
                  </td>
                </tr>
              ) : (
                bookings.map((bk, idx) => (
                  <tr key={bk._id} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 whitespace-nowrap">
                    <td className="py-2.5 px-3 text-center text-slate-500 font-medium tabular-nums">
                      {(page - 1) * limit + idx + 1}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <Link
                        href={`/admin/bookings/${bk._id}`}
                        className="font-semibold text-brand-primary hover:underline"
                      >
                        LR-{bk.lrNumber}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <span className="font-medium text-slate-900">{bk.consignee?.name || 'N/A'}</span>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="flex items-center gap-1.5 whitespace-nowrap tabular-nums">
                        <span className="font-medium text-slate-700 text-xs">
                          {formatDate(bk.deliveryDate || bk.updatedAt, 'dd/MM/yyyy')}
                        </span>
                        <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded">
                          {formatDate(bk.deliveryDate || bk.updatedAt, 'hh:mm a')}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <span className="font-semibold text-orange-600 tabular-nums">
                        {formatCurrency(bk.charges?.totalAmount || 0, { decimals: 0 })}
                      </span>
                    </td>
                    <td className="py-2 px-3.5 text-right">
                      <Button 
                        onClick={() => handleCollectCash(bk._id, bk.lrNumber, bk.charges?.totalAmount)}
                        className="bg-orange-500 hover:bg-orange-600 text-white shadow-none font-semibold h-7.5 px-3 rounded-lg inline-flex items-center gap-1.5 text-xs transition-all"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        Collect Cash
                      </Button>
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
        confirmText="Collect Cash"
      />
    </div>
  );
}
