'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { ThemeSelect } from '@/components/ui/theme-select';
import { Skeleton } from '@/components/ui/skeleton';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { formatDate } from '@/lib/dateUtils';
import { toast } from 'sonner';
import {
  QrCode,
  MapPin,
  CheckCircle2,
  Clock,
  Truck,
  Search,
  RefreshCw,
  ExternalLink,
  Share2,
  X,
  ArrowRight,
  UserCheck,
  Navigation,
  ChevronLeft,
  ChevronRight,
  Copy,
} from 'lucide-react';

interface GpsPoint {
  lat: number;
  lng: number;
  accuracy?: number;
  capturedAt?: string;
}

interface DispatchChallan {
  _id: string;
  challanNumber: string;
  challanDate: string;
  bookingCrossing?: 'Booking' | 'Crossing';
  status: 'pending' | 'in_transit' | 'delivered';
  receiveMethod?: 'qr' | 'manual';
  receivedAt?: string;
  receivedByName?: string;
  inTransitAt?: string;
  lorryHireAt?: string | null;
  lorryHireVoucherNo?: string | null;
  dispatchLocation?: GpsPoint;
  receiveLocation?: GpsPoint;
  branch?: { _id: string; name: string; code?: string };
  memoDestinationBranch?: { _id: string; name: string; code?: string };
  truckNo?: { _id: string; vehicleNumber: string };
  driverName?: { _id: string; name: string; phone?: string };
  bookings?: string[];
}

interface Stats {
  totalDispatched: number;
  qrReceived: number;
  manualReceived: number;
  pending: number;
}

export default function DispatchTrackingPage() {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [challans, setChallans] = useState<DispatchChallan[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalDispatched: 0,
    qrReceived: 0,
    manualReceived: 0,
    pending: 0,
  });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [mapChallan, setMapChallan] = useState<DispatchChallan | null>(null);
  const [manualTarget, setManualTarget] = useState<DispatchChallan | null>(null);
  const [manualLoading, setManualLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        date: dateFilter || 'all',
        status: statusFilter,
        method: methodFilter,
      });
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());

      const res = await fetch(`/api/admin/delivery/dispatch-tracking?${params.toString()}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Failed to load tracking data');
      const data = await res.json();
      setChallans(data.challans || []);
      setStats(
        data.stats || {
          totalDispatched: 0,
          qrReceived: 0,
          manualReceived: 0,
          pending: 0,
        }
      );
      setTotalPages(data.totalPages || 1);
      setTotalCount(data.totalCount || 0);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load dispatch tracking data');
    } finally {
      setLoading(false);
    }
  }, [page, dateFilter, statusFilter, methodFilter, debouncedSearch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleManualReceive = async () => {
    if (!manualTarget) return;
    setManualLoading(true);
    try {
      const res = await fetch(`/api/admin/delivery/receive-memo/${manualTarget._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'receive' }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to mark memo received');
        return;
      }
      toast.success(`Memo ${manualTarget.challanNumber} marked as received manually`);
      setManualTarget(null);
      fetchData();
    } catch {
      toast.error('Network error while marking memo received');
    } finally {
      setManualLoading(false);
    }
  };

  const handleShareWhatsApp = (ch: DispatchChallan) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${origin}/qr-receive/${ch._id}`;
    const displayNo = ch.branch?.code ? `${ch.branch.code}-${ch.challanNumber}` : ch.challanNumber;
    const msg = `Challan/Memo *${displayNo}* (${ch.branch?.name || 'Origin'} -> ${
      ch.memoDestinationBranch?.name || 'Destination'
    })\nTruck: ${ch.truckNo?.vehicleNumber || '-'}\n\nScan/Open link at destination to confirm receipt with 4-digit PIN:\n${url}`;
    const phone = ch.driverName?.phone ? ch.driverName.phone.replace(/\D/g, '') : '';
    const waUrl = phone
      ? `https://wa.me/${phone.length === 10 ? `91${phone}` : phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyQrLink = async (ch: DispatchChallan) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${origin}/qr-receive/${ch._id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('QR Receive link copied!');
    } catch {
      toast.error('Could not copy link');
    }
  };

  const formatDateTime = (iso?: string) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (startIso?: string | null, endIso?: string | null) => {
    if (!startIso || !endIso) return null;
    const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();
    if (!Number.isFinite(diffMs) || diffMs < 0) return null;
    const totalMins = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMins / (60 * 24));
    const hours = Math.floor((totalMins % (60 * 24)) / 60);
    const mins = totalMins % 60;
    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    parts.push(`${mins}m`);
    return parts.join(' ');
  };

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-visible py-0 gap-0">
        {/* Line 1: Unified Header + Live KPI Summary Pills + Refresh */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between px-5 py-3 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <QrCode className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Dispatch &amp; QR Tracking</span>
            </h1>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Track outgoing Challans, QR Scan receipts &amp; GPS dispatch/receive locations
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Compact KPI Strip */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs">
              <Truck className="w-3.5 h-3.5 text-slate-600" />
              <span className="text-slate-600 font-medium">Total:</span>
              <span className="font-bold text-slate-900 tabular-nums">{stats.totalDispatched}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('delivered');
                setMethodFilter(methodFilter === 'qr' ? 'all' : 'qr');
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                methodFilter === 'qr'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="font-medium">QR Scanned:</span>
              <span className="font-bold tabular-nums">{stats.qrReceived}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('delivered');
                setMethodFilter(methodFilter === 'manual' ? 'all' : 'manual');
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                methodFilter === 'manual'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span className="font-medium">Manual:</span>
              <span className="font-bold tabular-nums">{stats.manualReceived}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMethodFilter('all');
                setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending');
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                statusFilter === 'pending'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span className="font-medium">Pending:</span>
              <span className="font-bold tabular-nums">{stats.pending}</span>
            </button>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              disabled={loading}
              className="h-7 px-2.5 text-xs gap-1.5 border-slate-300"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Line 2: Slim Filter Strip (Synced with Challans / Receive Memo) */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2">
            <div className="relative w-full sm:w-[210px] shrink-0">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Challan No..."
                className="pl-8 pr-3 h-8 bg-white rounded-[6px] border border-[#64748b59] focus-visible:ring-2 focus-visible:ring-brand-primary/20 text-xs w-full"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end">
              {/* Segmented Date Quick Switch */}
              <div className="inline-flex items-center rounded-[6px] border border-[#64748b59] bg-white p-0.5 shrink-0 h-8">
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter('all');
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-[4px] text-xs font-medium whitespace-nowrap transition-colors ${
                    dateFilter === 'all'
                      ? 'bg-brand-primary text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  All Dates
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter(todayIso);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-[4px] text-xs font-medium whitespace-nowrap transition-colors ${
                    dateFilter === todayIso
                      ? 'bg-brand-primary text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter('7d');
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-[4px] text-xs font-medium whitespace-nowrap transition-colors ${
                    dateFilter === '7d'
                      ? 'bg-brand-primary text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Last 7 Days
                </button>
              </div>

              <div className="w-full sm:w-36 relative z-30">
                <DatePicker
                  value={dateFilter !== 'all' && dateFilter !== '7d' ? dateFilter : ''}
                  onChange={(val) => {
                    setDateFilter(val || 'all');
                    setPage(1);
                  }}
                  placeholder="Pick Date"
                  className="!rounded-[6px] !h-8 bg-white !border-[#64748b59] text-xs px-2.5"
                />
              </div>

              <div className="w-full sm:w-40 relative z-20">
                <ThemeSelect
                  name="status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value || 'all');
                    setPage(1);
                  }}
                  options={[
                    { label: 'All Statuses', value: 'all' },
                    { label: 'Pending / In Transit', value: 'pending' },
                    { label: 'Received', value: 'delivered' },
                  ]}
                  placeholder="All Statuses"
                  className="!rounded-[6px] !h-8 bg-white !border-[#64748b59] text-xs px-2.5"
                />
              </div>

              <div className="w-full sm:w-36 relative z-10">
                <ThemeSelect
                  name="method"
                  value={methodFilter}
                  onChange={(e) => {
                    setMethodFilter(e.target.value || 'all');
                    setPage(1);
                  }}
                  options={[
                    { label: 'All Methods', value: 'all' },
                    { label: 'QR Scanned', value: 'qr' },
                    { label: 'Manual Office', value: 'manual' },
                  ]}
                  placeholder="All Methods"
                  className="!rounded-[6px] !h-8 bg-white !border-[#64748b59] text-xs px-2.5"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Line 3: Data Table */}
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2.5 px-4">Challan</th>
                  <th className="py-2.5 px-3">Route</th>
                  <th className="py-2.5 px-3">Truck / Driver</th>
                  <th className="py-2.5 px-3 text-center">LRs</th>
                  <th className="py-2.5 px-3">Receive Status</th>
                  <th className="py-2.5 px-3 text-center">GPS</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-4 py-2.5">
                      <Skeleton className="h-7 w-full" />
                    </td>
                  </tr>
                ))
              ) : challans.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <QrCode className="w-8 h-8 text-slate-300" />
                      <p className="text-sm font-medium text-slate-700">
                        No challans found for the selected filters
                      </p>
                      {(dateFilter !== 'all' || statusFilter !== 'all' || methodFilter !== 'all' || search) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs mt-1"
                          onClick={() => {
                            setDateFilter('all');
                            setStatusFilter('all');
                            setMethodFilter('all');
                            setSearch('');
                            setPage(1);
                          }}
                        >
                          Reset All Filters
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                challans.map((ch) => {
                  const displayNo = ch.branch?.code
                    ? `${ch.branch.code}-${ch.challanNumber}`
                    : ch.challanNumber;
                  const viewHref =
                    ch.bookingCrossing === 'Crossing'
                      ? `/admin/challans/crossing/${ch._id}`
                      : `/admin/challans/${ch._id}`;
                  const hasDispatchGps = ch.dispatchLocation?.lat != null;
                  const hasReceiveGps = ch.receiveLocation?.lat != null;

                  return (
                    <tr key={ch._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 align-middle">
                        <Link
                          href={viewHref}
                          className="font-bold text-slate-900 hover:text-brand-primary hover:underline"
                        >
                          {displayNo}
                        </Link>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {formatDate(ch.challanDate)}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 align-middle">
                        <div className="flex items-center gap-1.5 font-medium text-slate-800">
                          <span>{ch.branch?.name || ch.branch?.code || '-'}</span>
                          <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="text-emerald-700 font-semibold">
                            {ch.memoDestinationBranch?.name || ch.memoDestinationBranch?.code || '-'}
                          </span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 align-middle">
                        <div className="font-semibold text-slate-800">
                          {ch.truckNo?.vehicleNumber || '-'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {ch.driverName?.name || '-'}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 align-middle text-center">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-slate-100 font-bold text-slate-700 tabular-nums">
                          {ch.bookings?.length || 0}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 align-middle">
                        {ch.status === 'delivered' ? (
                          <div className="space-y-0.5">
                            {ch.receiveMethod === 'qr' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                                <QrCode className="w-3 h-3" />
                                QR Scanned
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[11px]">
                                <CheckCircle2 className="w-3 h-3" />
                                Manual Office
                              </span>
                            )}
                            <div className="text-[11px] text-slate-500">
                              {formatDateTime(ch.receivedAt)}
                              {ch.receivedByName ? ` • ${ch.receivedByName}` : ''}
                            </div>
                            {(ch.lorryHireAt || ch.inTransitAt) && (
                              <div className="text-[11px] font-semibold text-emerald-700">
                                Transit: {formatDuration(ch.lorryHireAt || ch.inTransitAt, ch.receivedAt) || '-'}
                                {ch.lorryHireVoucherNo ? ` (${ch.lorryHireVoucherNo})` : ''}
                              </div>
                            )}
                          </div>
                        ) : ch.status === 'in_transit' ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                              <Clock className="w-3 h-3" />
                              In Transit (Scan Ready)
                            </span>
                            {ch.lorryHireVoucherNo && (
                              <div className="text-[11px] text-slate-500">
                                Lorry Hire: {ch.lorryHireVoucherNo}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[11px]">
                            <Clock className="w-3 h-3" />
                            Pending Lorry Hire
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 align-middle text-center">
                        <button
                          type="button"
                          onClick={() => setMapChallan(ch)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                            hasReceiveGps || hasDispatchGps
                              ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <MapPin className="w-3 h-3" />
                          {hasReceiveGps ? 'Verified' : hasDispatchGps ? 'Origin' : 'View'}
                        </button>
                      </td>

                      <td className="py-2.5 px-4 align-middle text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 w-7 p-0 text-slate-600 border-slate-300"
                            onClick={() => handleCopyQrLink(ch)}
                            title="Copy QR Receive Link"
                          >
                            <Copy className="w-3 h-3" />
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[11px] gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                            onClick={() => handleShareWhatsApp(ch)}
                            title="Send QR Receive Link via WhatsApp"
                          >
                            <Share2 className="w-3 h-3" />
                            WhatsApp
                          </Button>

                          {ch.status === 'in_transit' ? (
                            <Button
                              type="button"
                              size="sm"
                              className="h-7 px-2.5 text-[11px] gap-1 bg-brand-primary hover:bg-brand-primary/90 text-white"
                              onClick={() => setManualTarget(ch)}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Receive
                            </Button>
                          ) : ch.status === 'pending' ? (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold"
                              title="Create Lorry Hire first to mark In Transit before receiving"
                            >
                              <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                              Lorry Pending
                            </span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          </div>
        </CardContent>

        {/* Footer Pagination */}
        <div className="flex items-center justify-between px-5 py-2.5 border-t border-slate-200 bg-slate-50/70 text-xs text-slate-600">
          <span>
            Showing <span className="font-semibold text-slate-800">{challans.length}</span> of{' '}
            <span className="font-semibold text-slate-800">{totalCount}</span> challans
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 text-xs gap-1"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </Button>
            <span className="px-2 font-medium text-slate-700">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 text-xs gap-1"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {/* GPS Map View Modal */}
      {mapChallan && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                  <Navigation className="w-4 h-4 text-brand-primary" />
                  GPS Location History
                </h3>
                <p className="text-xs text-slate-500">
                  Challan{' '}
                  {mapChallan.branch?.code
                    ? `${mapChallan.branch.code}-${mapChallan.challanNumber}`
                    : mapChallan.challanNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMapChallan(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-slate-200 p-3 bg-slate-50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">1. Dispatch Created Location</span>
                  <span className="text-[11px] text-slate-500">
                    {mapChallan.branch?.name || 'Origin'}
                  </span>
                </div>
                {mapChallan.dispatchLocation?.lat != null ? (
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-slate-700">
                      {mapChallan.dispatchLocation.lat.toFixed(5)},{' '}
                      {mapChallan.dispatchLocation.lng.toFixed(5)}
                    </span>
                    <a
                      href={`https://maps.google.com/?q=${mapChallan.dispatchLocation.lat},${mapChallan.dispatchLocation.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                    >
                      Open Map <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ) : (
                  <p className="text-slate-500 italic">Location not captured at dispatch time</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3 bg-emerald-50/50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">2. Destination Receive Location</span>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    {mapChallan.memoDestinationBranch?.name || 'Destination'}
                  </span>
                </div>
                {mapChallan.receiveLocation?.lat != null ? (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-slate-700">
                        {mapChallan.receiveLocation.lat.toFixed(5)},{' '}
                        {mapChallan.receiveLocation.lng.toFixed(5)}
                        {mapChallan.receiveLocation.accuracy
                          ? ` (±${mapChallan.receiveLocation.accuracy}m)`
                          : ''}
                      </span>
                      <a
                        href={`https://maps.google.com/?q=${mapChallan.receiveLocation.lat},${mapChallan.receiveLocation.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                      >
                        Open Map <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Captured: {formatDateTime(mapChallan.receiveLocation.capturedAt || mapChallan.receivedAt)}
                    </p>
                  </div>
                ) : (
                  <p className="text-slate-500 italic">
                    {mapChallan.status === 'delivered'
                      ? 'Marked received without GPS coordinates'
                      : 'Waiting for QR scan at destination'}
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setMapChallan(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Receive Backup Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(manualTarget)}
        onClose={() => setManualTarget(null)}
        onConfirm={handleManualReceive}
        isLoading={manualLoading}
        title="Mark Memo Received (Manual Backup)"
        description={`Confirm manual office receipt for Challan ${
          manualTarget?.branch?.code
            ? `${manualTarget.branch.code}-${manualTarget.challanNumber}`
            : manualTarget?.challanNumber || ''
        }? All LRs in this challan will be marked Ready for Delivery.`}
        confirmText="Yes, Mark Received"
        closeOnConfirm={false}
      />
    </div>
  );
}
