'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, MapPin, Handshake, Info, CreditCard, PackageCheck, CheckCircle, MessageCircle, Clock, ChevronLeft, ChevronRight, Banknote, X } from 'lucide-react';
import { getWhatsAppShareLink } from '@/lib/whatsappShare';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { formatDate } from '@/lib/dateUtils';
import { formatCurrency } from '@/lib/currencyUtils';
import { useUserStore } from '@/store/useUserStore';
import { fetchLive, getCachedData } from '@/lib/liveCache';

export default function DeliveryEntryPage() {
  const { user } = useUserStore();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [activeTab, setActiveTab] = useState<'pending' | 'delivered'>('pending');

  const [toPayModal, setToPayModal] = useState<{
    id: string;
    lrNumber: string;
    amount: number;
  } | null>(null);
  const [toPaySubmitting, setToPaySubmitting] = useState(false);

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
    const statusParam = activeTab === 'pending' ? 'out_for_delivery' : 'delivered';
    const url = `/api/admin/delivery/delivery-entry?search=${encodeURIComponent(searchTerm)}&page=${page}&limit=${limit}&status=${statusParam}`;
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
  }, [searchTerm, page, limit, activeTab]);

  const executeDeliver = async (
    id: string,
    lrNumber: string,
    action: 'deliver' | 'deliver_and_collect' = 'deliver'
  ) => {
    try {
      setToPaySubmitting(true);
      const res = await fetch(`/api/admin/delivery/delivery-entry/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      toast.success(
        action === 'deliver_and_collect'
          ? `LR-${lrNumber} delivered & cash collected!`
          : `LR-${lrNumber} delivered successfully!`
      );
      setToPayModal(null);
      fetchBookings();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setToPaySubmitting(false);
    }
  };

  const handleDeliver = (id: string, lrNumber: string, paymentCondition: string, amountToCollect: number) => {
    if (paymentCondition === 'to_pay') {
      setToPayModal({ id, lrNumber, amount: amountToCollect || 0 });
      return;
    }

    setConfirmDialog({
      isOpen: true,
      title: 'Confirm Delivery',
      description: `Are you sure you want to mark LR-${lrNumber} as Delivered?`,
      variant: 'primary',
      onConfirm: () => executeDeliver(id, lrNumber, 'deliver')
    });
  };

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        {/* Line 1: Unified Title & Tabs */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Delivery Entry</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">Manage parcels ready for delivery and view delivery history</p>
          </div>
          <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 shrink-0">
            <button
              onClick={() => { setBookings([]); setActiveTab('pending'); setPage(1); }}
              className={`cursor-pointer px-3.5 py-1.5 rounded-md font-semibold text-xs transition-all ${
                activeTab === 'pending' 
                  ? 'bg-white text-brand-primary shadow-none border border-slate-200/70' 
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Pending Deliveries
            </button>
            <button
              onClick={() => { setBookings([]); setActiveTab('delivered'); setPage(1); }}
              className={`cursor-pointer px-3.5 py-1.5 rounded-md font-semibold text-xs transition-all ${
                activeTab === 'delivered' 
                  ? 'bg-white text-brand-primary shadow-none border border-slate-200/70' 
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Delivered History
            </button>
          </div>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
          <span className="text-xs font-medium text-slate-500 hidden sm:inline-block">
            Showing <span className="font-semibold text-slate-700">{bookings.length}</span> {activeTab === 'pending' ? 'Pending' : 'Delivered'} LRs
          </span>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <Input 
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              placeholder="Search LR No, Consignee Name, or Phone..."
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
                <th className="py-2.5 px-3.5">Origin</th>
                <th className="py-2.5 px-3.5">Amount</th>
                {activeTab === 'delivered' && (
                  <th className="py-2.5 px-3.5">Delivered On</th>
                )}
                <th className="py-2.5 px-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={activeTab === 'delivered' ? 7 : 6} className="p-12 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-6 h-6 border-2 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                      <span>Loading...</span>
                    </div>
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={activeTab === 'delivered' ? 7 : 6} className="p-16 text-center text-slate-500">
                    <PackageCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-base font-semibold text-slate-900">
                      {activeTab === 'pending' ? 'No Pending Deliveries' : 'No Delivery History'}
                    </p>
                    <p className="text-sm mt-1">
                      {activeTab === 'pending' ? 'All received parcels have been delivered.' : 'No parcels have been delivered yet.'}
                    </p>
                  </td>
                </tr>
              ) : (
                bookings.map((bk, idx) => {
                  const isToPay = bk.paymentCondition === 'to_pay';
                  return (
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
                        <span className="text-xs text-slate-500 ml-2 tabular-nums">
                          {formatDate(bk.bookingDate)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span className="font-medium text-slate-900">{bk.consignee?.name || 'N/A'}</span>
                        {bk.consignee?.phone && (
                          <span className="text-xs text-slate-500 ml-1.5">({bk.consignee.phone})</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-700 font-medium capitalize">
                        {bk.bookingBranch?.name || bk.branch?.name || bk.originBranch?.name || 'N/A'}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            isToPay ? 'bg-orange-100 text-orange-700 border border-orange-200' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}>
                            {isToPay ? 'TO PAY' : bk.paymentCondition?.toUpperCase()}
                          </span>
                          {isToPay && (
                            <span className="font-semibold text-slate-900 tabular-nums">
                              {formatCurrency(bk.charges?.totalAmount || 0, { decimals: 0 })}
                            </span>
                          )}
                        </div>
                      </td>
                      {activeTab === 'delivered' && (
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
                      )}
                      <td className="py-2 px-3.5 text-right">
                        {activeTab === 'pending' ? (
                          <Button 
                            onClick={() => handleDeliver(bk._id, bk.lrNumber, bk.paymentCondition, bk.charges?.totalAmount)}
                            className="bg-brand-primary hover:bg-brand-primary-dark text-white shadow-none font-semibold h-7.5 px-3 rounded-lg inline-flex items-center gap-1.5 text-xs transition-all"
                          >
                            <Handshake className="w-3.5 h-3.5" />
                            Deliver Goods
                          </Button>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            {bk.consignee?.phone && bk.consignee.phone !== '0000000000' && bk.consignee.phone.length >= 10 && (
                              <a 
                                href={(() => {
                                  const logisticNameStr = user?.logisticName || 'Trust Logistic';
                                  return getWhatsAppShareLink(
                                    bk.consignee.phone, 
                                    `Hello ${bk.consignee?.name || 'Customer'},\nYour goods for LR No: ${bk.lrNumber} have been successfully delivered by ${logisticNameStr}. Thank you for using our services!`
                                  );
                                })()}
                                target="whatsapp_share_tab"
                                rel="noopener noreferrer"
                                className="p-2 bg-green-50 text-green-600 rounded-lg border border-green-100 hover:bg-green-100 transition-colors"
                                title="Share status on WhatsApp"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                            )}
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 font-bold rounded-lg border border-emerald-100">
                              <CheckCircle className="w-4 h-4" />
                              Delivered
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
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
        confirmText="Confirm Delivery"
      />

      {/* Smart To-Pay Delivery Modal (Deliver & Collect Cash OR Deliver Only) */}
      {toPayModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => !toPaySubmitting && setToPayModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <Banknote className="w-4.5 h-4.5 text-amber-700" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    To-Pay Delivery: LR-{toPayModal.lrNumber}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Collectable Amount:{' '}
                    <strong className="text-slate-900">
                      {formatCurrency(toPayModal.amount || 0, { decimals: 0 })}
                    </strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={toPaySubmitting}
                onClick={() => setToPayModal(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              જો પાર્ટીએ અત્યારે જ રોકડ આપી દીધી હોય તો <strong>Deliver &amp; Collect Cash</strong> દબાવો (સીધું Branch Ledger માં જમા થઈ જશે), અથવા જો પૈસા પછી લેવાના હોય તો <strong>Deliver Only</strong> દબાવો.
            </p>

            <div className="space-y-2 pt-1">
              <Button
                type="button"
                disabled={toPaySubmitting}
                onClick={() => executeDeliver(toPayModal.id, toPayModal.lrNumber, 'deliver_and_collect')}
                className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm rounded-xl gap-2"
              >
                <Banknote className="w-4 h-4" />
                Deliver &amp; Collect Cash ({formatCurrency(toPayModal.amount || 0, { decimals: 0 })})
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={toPaySubmitting}
                onClick={() => executeDeliver(toPayModal.id, toPayModal.lrNumber, 'deliver')}
                className="w-full h-9 border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs rounded-xl"
              >
                Deliver Only (Keep Cash Pending)
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
