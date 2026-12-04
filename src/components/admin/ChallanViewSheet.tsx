'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ArrowLeft, Printer, Pencil, Search, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Link from 'next/link';
import { useUserStore } from '@/store/useUserStore';
import { formatDate } from '@/lib/dateUtils';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { formatCurrency, amountToWords } from '@/lib/currencyUtils';

interface ChallanViewSheetProps {
  backUrl?: string;
  editBaseUrl?: string;
  docBadgeLabel?: string;
  headingLabel?: string;
  notFoundText?: string;
  backButtonLabel?: string;
  autoPrint?: boolean;
}

export default function ChallanViewSheet({
  backUrl = '/admin/challans',
  editBaseUrl = '/admin/challans',
  docBadgeLabel = 'Dispatch Challan',
  headingLabel = 'Challan',
  notFoundText = 'Challan not found.',
  backButtonLabel = 'Back to Challans',
  autoPrint = false,
}: ChallanViewSheetProps) {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const hasAutoPrintedRef = useRef(false);

  const [challan, setChallan] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [printTime, setPrintTime] = useState('');
  const [qrZoomOpen, setQrZoomOpen] = useState(false);

  const user = useUserStore((state) => state.user);
  const canEdit = user?.role === 'superadmin' || user?.role === 'logistic' || user?.permissions?.challans?.canEdit !== false;
  const sessionLogisticName = user?.logisticName || 'Trust Logistic';

  useEffect(() => {
    async function fetchChallan() {
      try {
        const res = await fetch(`/api/admin/challans/${id}`);
        if (!res.ok) throw new Error('Challan not found');
        const data = await res.json();
        setChallan(data);
      } catch (error) {
        toast.error('Could not load Challan details');
      } finally {
        setIsLoading(false);
      }
    }
    if (id) fetchChallan();
  }, [id]);

  const logisticName = challan?.logisticId?.name || sessionLogisticName;
  const companyLogo = challan?.logisticId?.companyLogo || '';
  const companyInitials = logisticName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0]?.toUpperCase())
    .join('') || 'TL';
  const companyAddress = [
    challan?.branch?.address,
    challan?.branch?.city,
    challan?.branch?.state,
    challan?.branch?.pincode,
  ]
    .filter(Boolean)
    .join(', ');
  const companyGstin = challan?.logisticId?.gstNumber || challan?.branch?.gstNumber || '';
  const companyPhone = challan?.logisticId?.phone || challan?.branch?.phone || '';

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, pageSize]);

  const indexedBookings = useMemo(() => {
    const list = challan?.bookings || [];
    return list.map((b: any, idx: number) => {
      const packages = b.items?.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0) || 1;
      const weight = b.items?.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0) || 0;
      const lrTotal = Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0;
      const lrFreight = Number(b.charges?.freightAmount) || 0;
      const station = b.destinationBranch?.name || b.destinationBranch?.code || (b.deliveryLocation?.length !== 24 ? b.deliveryLocation : null) || 'N/A';
      return { b, srNo: idx + 1, packages, weight, lrTotal, lrFreight, station };
    });
  }, [challan?.bookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return indexedBookings;
    return indexedBookings.filter(({ b, station }: any) => {
      const lrStr = `lr-${b.lrNumber || ''}`.toLowerCase();
      const rawLr = String(b.lrNumber || '').toLowerCase();
      const consignor = (b.consignor?.name || '').toLowerCase();
      const consignee = (b.consignee?.name || '').toLowerCase();
      return lrStr.includes(q) || rawLr.includes(q) || consignor.includes(q) || consignee.includes(q) || station.toLowerCase().includes(q);
    });
  }, [indexedBookings, searchQuery]);

  const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredBookings.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedBookings = useMemo(() => {
    if (pageSize === 0) return filteredBookings;
    const start = (safePage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, safePage, pageSize]);

  const totals = useMemo(() => {
    return indexedBookings.reduce(
      (acc: any, item: any) => {
        acc.packages += item.packages;
        acc.weight += item.weight;
        acc.freight += item.lrFreight;
        if (item.b.paymentCondition === 'to_pay') acc.toPay += item.lrTotal;
        if (item.b.paymentCondition === 'paid') acc.paid += item.lrTotal;
        if (item.b.paymentCondition === 'tbb') acc.tbb += item.lrTotal;
        return acc;
      },
      { packages: 0, weight: 0, freight: 0, toPay: 0, paid: 0, tbb: 0 }
    );
  }, [indexedBookings]);

  const formatNow = () =>
    new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

  useEffect(() => {
    setPrintTime(formatNow());
  }, []);

  const handlePrint = () => {
    setPrintTime(formatNow());
    setTimeout(() => window.print(), 50);
  };

  useEffect(() => {
    if (isLoading || !challan || hasAutoPrintedRef.current) return;
    const isPrintParam =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('print') === '1';
    if (autoPrint || isPrintParam) {
      hasAutoPrintedRef.current = true;
      const timer = setTimeout(() => {
        setPrintTime(formatNow());
        setTimeout(() => window.print(), 50);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [isLoading, challan, autoPrint]);

  if (isLoading) {
    return <div className="p-8 text-center text-gray-500">Loading Challan details...</div>;
  }

  if (!challan) {
    return (
      <div className="p-8 text-center text-gray-500 space-y-4">
        <p>{notFoundText}</p>
        <Button onClick={() => router.push(backUrl)}>{backButtonLabel}</Button>
      </div>
    );
  }

  // Calculate totals
  const totalLrsCount = challan.bookings?.length || 0;
  const totalPackages = challan.bookings?.reduce((acc: number, b: any) => {
    return acc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0) || 0);
  }, 0) || 0;
  const totalWeight = challan.bookings?.reduce((acc: number, b: any) => {
    return acc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0) || 0);
  }, 0) || 0;

  return (
    <div className="w-full pb-2 print:p-0 print:m-0">
      {/* Unified Single Sheet View Details Card */}
      <div className="bg-white border border-slate-300/90 shadow-none rounded-xl print:border-none print:shadow-none print:rounded-none">
        {/* Unified Header - Screen Only */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-2.5 print:hidden">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              onClick={() => router.push(backUrl)}
              variant="outline"
              className="h-8 w-8 p-0 rounded-lg shrink-0 text-slate-600 hover:text-brand-primary hover:bg-brand-primary/10 transition-colors border border-slate-200 shadow-none"
              title="Go Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold text-slate-800 leading-tight uppercase">
                  {challan.branch?.code || 'GL'}-{challan.challanNumber}
                </h1>
                <StatusBadge status={challan.status || 'in_transit'} />
              </div>
              <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                {logisticName} • {formatDate(challan.challanDate)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            {canEdit && (
              <Link href={`${editBaseUrl}/${id}/edit`}>
                <Button type="button" variant="outline" className="h-8.5 px-3 rounded-[8px] bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 shadow-none transition-colors">
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </Button>
              </Link>
            )}
            <Button type="button" onClick={handlePrint} className="h-8.5 px-3.5 rounded-[8px] bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold flex items-center gap-1.5 shadow-none transition-colors">
              <Printer className="w-3.5 h-3.5" /> Print
            </Button>
          </div>
        </div>

        <div className="px-4 py-3 space-y-3 print:p-0">
          {/* 1. Fillup Metadata Summary Grid - Screen Only */}
          <div className="bg-slate-50/70 border border-slate-200/90 rounded-lg px-4 py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 print:hidden">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2.5 flex-1">
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">Branch</span>
                <span className="font-semibold text-xs text-slate-800 mt-0.5 block">{challan.branch?.name || challan.branch || 'ASL'}</span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">CH No</span>
                <span className="font-bold text-xs text-brand-primary tabular-nums mt-0.5 block uppercase">
                  {challan.branch?.code || 'GL'}-{challan.challanNumber}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">Challan Date</span>
                <span className="font-semibold text-xs text-slate-800 tabular-nums mt-0.5 block">{formatDate(challan.challanDate)}</span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">LR Type</span>
                <span className="font-semibold text-xs text-slate-800 mt-0.5 block">{challan.bookingCrossing || 'Booking'}</span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">Destination</span>
                <span className="font-semibold text-xs text-slate-800 mt-0.5 block">{challan.memoDestinationBranch?.name || challan.memoDestinationBranch || 'All Branches'}</span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">Truck No.</span>
                <span className="font-bold text-xs text-slate-800 uppercase mt-0.5 block">{challan.truckNo?.vehicleNumber || challan.truckNo || 'N/A'}</span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">Driver Name</span>
                <span className="font-semibold text-xs text-slate-800 mt-0.5 block">{challan.driverName?.name || challan.driverName || 'N/A'}</span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">Agent / Broker</span>
                <span className="font-semibold text-xs text-slate-800 mt-0.5 block">{challan.agent || 'N/A'}</span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">CEWB No.</span>
                <span className={`font-semibold text-xs tabular-nums mt-0.5 block ${challan.cewbNo ? 'font-mono text-emerald-700' : 'text-slate-400'}`}>
                  {challan.cewbNo || '-'}
                </span>
              </div>
            </div>

            {challan._id && (
              <div className="flex sm:flex-col items-center justify-center gap-2 sm:gap-1 sm:pl-4 sm:border-l border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setQrZoomOpen(true)}
                  title="Click to Zoom QR Code"
                  className="flex flex-col items-center bg-white border border-slate-200 rounded-lg p-2 hover:border-brand-primary hover:shadow-xs transition-all cursor-pointer group"
                >
                  <QRCodeSVG
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/qr-receive/${challan._id}`}
                    size={80}
                    level="M"
                  />
                  <span className="text-[8.5px] font-bold uppercase tracking-wider text-slate-600 group-hover:text-brand-primary mt-1 leading-none">
                    Scan Receive • Zoom
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Printable Sheet Area */}
          <div
            className="bg-white print:p-[10mm] print:m-0 print:w-full print:border-none"
            id="challan-print-area"
            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
          >
            <style>{`
              @media print {
                @page {
                  size: A4 portrait;
                  margin: 0;
                }
                #challan-print-area table {
                  border-collapse: collapse !important;
                  width: 100% !important;
                }
                #challan-print-area table th,
                #challan-print-area table td {
                  font-size: 11.5px !important;
                  padding: 5px 4px !important;
                  border: 1px solid #cbd5e1 !important;
                }
                #challan-print-area table thead th {
                  font-size: 10px !important;
                  letter-spacing: 0.02em !important;
                }
                #challan-print-area table td.print-party-cell {
                  font-size: 10.5px !important;
                  max-width: 118px !important;
                }
                #challan-print-area table tfoot td {
                  font-size: 11.5px !important;
                }
                #challan-print-area .print-summary-box,
                #challan-print-area .print-summary-box * {
                  font-size: 11px !important;
                  line-height: 1.4 !important;
                }
                #challan-print-area .print-summary-words,
                #challan-print-area .print-summary-words * {
                  font-size: 10.5px !important;
                }
                #challan-print-area .print-header-title {
                  font-size: 17px !important;
                  line-height: 1.2 !important;
                }
                #challan-print-area .print-header-address {
                  font-size: 11px !important;
                  line-height: 1.35 !important;
                }
                #challan-print-area .print-header-meta,
                #challan-print-area .print-header-meta * {
                  font-size: 10.5px !important;
                  line-height: 1.3 !important;
                }
                #challan-print-area .print-doc-badge {
                  font-size: 9.5px !important;
                  line-height: 1.2 !important;
                }
                #challan-print-area .print-doc-no {
                  font-size: 16px !important;
                  line-height: 1.25 !important;
                }
                #challan-print-area .print-doc-date {
                  font-size: 11px !important;
                  line-height: 1.3 !important;
                }
                #challan-print-area .print-info-grid,
                #challan-print-area .print-info-grid * {
                  font-size: 13.5px !important;
                  line-height: 1.45 !important;
                }
                #challan-print-area .print-challan-heading {
                  font-size: 16px !important;
                  line-height: 1.3 !important;
                  letter-spacing: 0.16em !important;
                }
                #challan-print-area .print-timestamp {
                  font-size: 9px !important;
                  line-height: 1.2 !important;
                }
              }
            `}</style>

            {printTime && (
              <div className="hidden print:block print-timestamp text-slate-500 mb-1.5 tabular-nums">
                {printTime}
              </div>
            )}

            {/* SaaS Print Header (Print Only) */}
            <div className="hidden print:block mb-4 border border-slate-300 rounded-md overflow-hidden">
              <div className="flex items-stretch justify-between bg-slate-50/80">
                <div className="flex items-center gap-3 px-4 py-2.5">
                  {companyLogo ? (
                    <img
                      src={companyLogo}
                      alt={logisticName}
                      className="w-11 h-11 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-brand-primary text-white font-bold text-lg flex items-center justify-center shrink-0 tracking-tight">
                      {companyInitials}
                    </div>
                  )}
                  <div>
                    <h1 className="print-header-title font-bold text-slate-900 uppercase tracking-tight">
                      {logisticName}
                    </h1>
                    {companyAddress && (
                      <p className="print-header-address text-slate-600 mt-0.5">{companyAddress}</p>
                    )}
                    {(companyGstin || companyPhone) && (
                      <div className="print-header-meta flex items-center gap-3 font-semibold text-slate-700 mt-1">
                        {companyGstin && <span>GSTIN: {companyGstin}</span>}
                        {companyGstin && companyPhone && <span className="text-slate-300">•</span>}
                        {companyPhone && <span>Phone: {companyPhone}</span>}
                      </div>
                    )}
                  </div>
                </div>
                <div className="bg-brand-primary/[0.06] border-l border-slate-200 px-3.5 py-2 flex items-center gap-3 min-w-[235px]">
                  <div className="flex flex-col justify-center items-end text-right flex-1">
                    <span className="print-doc-badge font-bold uppercase tracking-[0.14em] text-brand-primary">
                      {docBadgeLabel}
                    </span>
                    <span className="print-doc-no font-bold text-slate-900 tabular-nums mt-0.5 uppercase">
                      <span className="text-[11px] font-semibold text-slate-500 mr-1.5 normal-case">CH No =</span>
                      {challan.branch?.code || 'ASL'}-{challan.challanNumber}
                    </span>
                    <span className="print-doc-date font-medium text-slate-600 tabular-nums mt-0.5">
                      Date: {formatDate(challan.challanDate)}
                    </span>
                  </div>
                  {challan._id && (
                    <div className="flex flex-col items-center justify-center bg-white border border-slate-200 rounded p-1.5 shrink-0">
                      <QRCodeSVG
                        value={`${typeof window !== 'undefined' ? window.location.origin : ''}/qr-receive/${challan._id}`}
                        size={68}
                        level="M"
                      />
                      <span className="text-[7.5px] font-bold uppercase tracking-wider text-slate-600 mt-0.5 leading-none">
                        Scan Receive
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Centered Challan Title (Print Only) */}
            <div className="hidden print:block text-center mt-4 mb-3">
              <h2 className="print-challan-heading font-bold text-brand-primary uppercase">
                {headingLabel}
              </h2>
            </div>

            {/* Info Grid (Print Only) */}
            <div className="hidden print:grid print-info-grid grid-cols-2 gap-y-2 gap-x-12 px-3 mb-5 text-slate-800">
              <div className="flex">
                <span className="w-28 text-slate-600 font-medium">From</span>
                <span className="mr-2 text-slate-400">:</span>
                <span className="uppercase font-semibold text-slate-900">{challan.branch?.name || challan.branch || 'N/A'}</span>
              </div>
              <div className="flex">
                <span className="w-28 text-slate-600 font-medium">To</span>
                <span className="mr-2 text-slate-400">:</span>
                <span className="uppercase font-semibold text-slate-900">{challan.memoDestinationBranch?.name || challan.memoDestinationBranch || 'All Branches'}</span>
              </div>
              <div className="flex">
                <span className="w-28 text-slate-600 font-medium">Truck No</span>
                <span className="mr-2 text-slate-400">:</span>
                <span className="uppercase font-semibold text-slate-900">{challan.truckNo?.vehicleNumber || challan.truckNo || 'N/A'}</span>
              </div>
              <div className="flex">
                <span className="w-28 text-slate-600 font-medium">Date</span>
                <span className="mr-2 text-slate-400">:</span>
                <span className="font-semibold text-slate-900 tabular-nums">{formatDate(challan.challanDate)}</span>
              </div>
              <div className="flex">
                <span className="w-28 text-slate-600 font-medium">Driver Name</span>
                <span className="mr-2 text-slate-400">:</span>
                <span className="capitalize font-semibold text-slate-900">
                  {String(challan.driverName?.name || challan.driverName || 'N/A').toLowerCase()}
                </span>
              </div>
              <div className="flex">
                <span className="w-28 text-slate-600 font-medium">CEWB No</span>
                <span className="mr-2 text-slate-400">:</span>
                <span className="font-semibold text-slate-900 tabular-nums">{challan.cewbNo || '-'}</span>
              </div>
            </div>

            {/* Loaded Lorry Receipts Table (Screen & Print) */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1.5 mb-2 border-b border-slate-100 print:hidden">
                <div className="flex items-center gap-1.5">
                  <span className="w-1 h-2.5 bg-brand-primary/70 rounded-full inline-block"></span>
                  <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
                    Loaded Lorry Receipts ({totalLrsCount})
                  </span>
                </div>
                {totalLrsCount > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 sm:w-56">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search LR, party, station..."
                        className="w-full h-7.5 pl-8 pr-7 text-xs bg-slate-50/80 border border-slate-200 rounded-md text-slate-700 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 transition-all"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          title="Clear search"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {totalLrsCount > 10 && (
                      <select
                        value={pageSize}
                        onChange={(e) => setPageSize(Number(e.target.value))}
                        className="h-7.5 px-2 text-xs bg-slate-50/80 border border-slate-200 rounded-md text-slate-600 font-medium focus:outline-none focus:border-brand-primary"
                        aria-label="Rows per page"
                      >
                        <option value={25}>25 / page</option>
                        <option value={50}>50 / page</option>
                        <option value={100}>100 / page</option>
                        <option value={0}>All ({totalLrsCount})</option>
                      </select>
                    )}
                  </div>
                )}
              </div>
              <div className="border border-slate-300/90 rounded-lg overflow-hidden bg-white print:border-none print:rounded-none print:my-2 print:overflow-visible">
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-brand-primary/[0.06] border-b border-brand-primary/20 divide-x divide-slate-200/80 booking-table-header font-semibold uppercase text-slate-600 tracking-wider print:bg-slate-100 print:text-slate-700 print:border-b print:border-slate-300 whitespace-nowrap">
                        <th className="py-2 px-2 w-9 text-center print:hidden">Sr.</th>
                        <th className="py-2 px-2 print:py-2 print:px-1.5">LR No</th>
                        <th className="py-2 px-2 print:py-2 print:px-2">Consignor</th>
                        <th className="py-2 px-2 print:py-2 print:px-2">Consignee</th>
                        <th className="py-2 px-2 print:py-2 print:px-1.5 text-center">Pkgs</th>
                        <th className="py-2 px-2 print:py-2 print:px-1.5 text-center">Weight</th>
                        <th className="py-2 px-2 print:py-2 print:px-1.5 text-right">Freight</th>
                        <th className="py-2 px-2 print:py-2 print:px-1.5 text-right text-orange-700">To Pay</th>
                        <th className="py-2 px-2 print:py-2 print:px-1.5 text-right text-emerald-700">Paid</th>
                        <th className="py-2 px-2 print:py-2 print:px-1.5 text-right text-blue-700">T.B.B</th>
                        <th className="py-2 px-2 print:py-2 print:px-1.5">Station</th>
                        <th className="hidden print:table-cell py-2 px-1.5 text-right">Refund</th>
                      </tr>
                    </thead>

                    {/* Screen Rows (Paginated & Filtered) */}
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700 bg-white print:hidden">
                      {indexedBookings.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="py-8 text-center text-slate-400 font-medium">No bookings loaded on this challan.</td>
                        </tr>
                      ) : paginatedBookings.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="py-8 text-center text-slate-400 font-medium">
                            No LRs matching &ldquo;{searchQuery}&rdquo;.
                          </td>
                        </tr>
                      ) : (
                        paginatedBookings.map(({ b, srNo, packages, weight, lrTotal, lrFreight, station }: any) => (
                          <tr key={b._id} className="hover:bg-slate-50/70 transition-colors divide-x divide-slate-100">
                            <td className="py-2 px-2 text-center text-slate-400 tabular-nums whitespace-nowrap">{srNo}</td>
                            <td className="py-2 px-2 font-semibold text-brand-primary tabular-nums whitespace-nowrap">
                              <Link href={`/admin/bookings/${b._id}`} className="hover:underline">
                                LR-{b.lrNumber}
                              </Link>
                            </td>
                            <td className="py-2 px-2 truncate max-w-[130px] xl:max-w-[180px]">{b.consignor?.name || 'N/A'}</td>
                            <td className="py-2 px-2 truncate max-w-[130px] xl:max-w-[180px]">{b.consignee?.name || 'N/A'}</td>
                            <td className="py-2 px-2 text-center tabular-nums whitespace-nowrap">{packages}</td>
                            <td className="py-2 px-2 text-center tabular-nums whitespace-nowrap">{weight} KG</td>
                            <td className="py-2 px-2 text-right font-semibold tabular-nums whitespace-nowrap">{formatCurrency(lrFreight)}</td>
                            <td className="py-2 px-2 text-right font-semibold text-orange-600 tabular-nums whitespace-nowrap">
                              {b.paymentCondition === 'to_pay' ? formatCurrency(lrTotal) : '-'}
                            </td>
                            <td className="py-2 px-2 text-right font-semibold text-emerald-600 tabular-nums whitespace-nowrap">
                              {b.paymentCondition === 'paid' ? formatCurrency(lrTotal) : '-'}
                            </td>
                            <td className="py-2 px-2 text-right font-semibold text-blue-600 tabular-nums whitespace-nowrap">
                              {b.paymentCondition === 'tbb' ? formatCurrency(lrTotal) : '-'}
                            </td>
                            <td className="py-2 px-2 uppercase font-semibold text-brand-primary whitespace-nowrap">{station}</td>
                          </tr>
                        ))
                      )}
                    </tbody>

                    {/* Print Rows (Always Full List) */}
                    <tbody className="hidden print:table-row-group divide-y divide-slate-200 font-medium text-slate-800 bg-white">
                      {indexedBookings.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="p-4 text-center text-slate-500">No bookings loaded on this challan.</td>
                        </tr>
                      ) : (
                        indexedBookings.map(({ b, packages, weight, lrTotal, lrFreight, station }: any) => (
                          <tr key={`print-${b._id}`} className="border-b border-slate-200 break-inside-avoid">
                            <td className="py-2 px-1.5 font-semibold text-brand-primary tabular-nums whitespace-nowrap">{b.lrNumber}</td>
                            <td className="py-2 px-2 print-party-cell truncate">
                              {b.consignor?.name || 'N/A'}
                            </td>
                            <td className="py-2 px-2 print-party-cell truncate">
                              {b.consignee?.name || 'N/A'}
                            </td>
                            <td className="py-2 px-1.5 text-center tabular-nums whitespace-nowrap">{packages}</td>
                            <td className="py-2 px-1.5 text-center tabular-nums whitespace-nowrap">{weight} KG</td>
                            <td className="py-2 px-1.5 text-right font-semibold tabular-nums whitespace-nowrap">{formatCurrency(lrFreight)}</td>
                            <td className="py-2 px-1.5 text-right font-semibold text-orange-600 tabular-nums whitespace-nowrap">
                              {b.paymentCondition === 'to_pay' ? formatCurrency(lrTotal) : '-'}
                            </td>
                            <td className="py-2 px-1.5 text-right font-semibold text-emerald-600 tabular-nums whitespace-nowrap">
                              {b.paymentCondition === 'paid' ? formatCurrency(lrTotal) : '-'}
                            </td>
                            <td className="py-2 px-1.5 text-right font-semibold text-blue-600 tabular-nums whitespace-nowrap">
                              {b.paymentCondition === 'tbb' ? formatCurrency(lrTotal) : '-'}
                            </td>
                            <td className="py-2 px-1.5 uppercase font-semibold text-brand-primary whitespace-nowrap">{station}</td>
                            <td className="py-2 px-1.5 text-right tabular-nums whitespace-nowrap"></td>
                          </tr>
                        ))
                      )}
                    </tbody>

                    {/* Grand Summary Row (Always All LRs) */}
                    <tfoot>
                      {/* Screen Summary Row */}
                      <tr className="bg-brand-primary/[0.04] font-bold text-slate-800 border-t border-brand-primary/20 divide-x divide-slate-200/80 whitespace-nowrap print:hidden">
                        <td colSpan={2} className="py-2 px-2 text-left uppercase text-[11px]">
                          Total LRs: <span className="text-brand-primary font-bold">{totalLrsCount}</span>
                        </td>
                        <td colSpan={2} className="py-2 px-2 text-right text-[11px] uppercase text-slate-600">Total:</td>
                        <td className="py-2 px-2 text-center text-brand-primary font-bold tabular-nums">{totals.packages}</td>
                        <td className="py-2 px-2 text-center text-brand-primary font-bold tabular-nums">{totals.weight} KG</td>
                        <td className="py-2 px-2 text-right text-brand-primary font-bold tabular-nums">
                          {formatCurrency(totals.freight)}
                        </td>
                        <td className="py-2 px-2 text-right text-orange-600 font-bold tabular-nums">
                          {formatCurrency(totals.toPay)}
                        </td>
                        <td className="py-2 px-2 text-right text-emerald-600 font-bold tabular-nums">
                          {formatCurrency(totals.paid)}
                        </td>
                        <td className="py-2 px-2 text-right text-blue-600 font-bold tabular-nums">
                          {formatCurrency(totals.tbb)}
                        </td>
                        <td className="py-2 px-2"></td>
                      </tr>

                      {/* Print Summary Row */}
                      <tr className="hidden print:table-row bg-slate-50 font-bold text-slate-900 border-t border-slate-300 whitespace-nowrap">
                        <td colSpan={2} className="p-1.5 text-left uppercase text-[11px]">
                          Total LRs: <span className="text-brand-primary font-bold">{totalLrsCount}</span>
                        </td>
                        <td className="p-1.5 text-right text-[11px] uppercase text-slate-600">Total:</td>
                        <td className="p-1.5 text-center text-brand-primary font-bold tabular-nums">{totals.packages}</td>
                        <td className="p-1.5 text-center text-brand-primary font-bold tabular-nums">{totals.weight} KG</td>
                        <td className="p-1.5 text-right text-brand-primary font-bold tabular-nums">
                          {formatCurrency(totals.freight)}
                        </td>
                        <td className="p-1.5 text-right text-orange-600 font-bold tabular-nums">
                          {formatCurrency(totals.toPay)}
                        </td>
                        <td className="p-1.5 text-right text-emerald-600 font-bold tabular-nums">
                          {formatCurrency(totals.paid)}
                        </td>
                        <td className="p-1.5 text-right text-blue-600 font-bold tabular-nums">
                          {formatCurrency(totals.tbb)}
                        </td>
                        <td className="p-1.5"></td>
                        <td className="p-1.5"></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                {(filteredBookings.length > 0 && (totalPages > 1 || searchQuery)) && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 border-t border-slate-200 bg-slate-50/70 text-xs text-slate-500 print:hidden">
                    <span>
                      Showing{' '}
                      <span className="font-semibold text-slate-700">
                        {pageSize === 0 ? 1 : (safePage - 1) * pageSize + 1}
                      </span>
                      –
                      <span className="font-semibold text-slate-700">
                        {pageSize === 0 ? filteredBookings.length : Math.min(safePage * pageSize, filteredBookings.length)}
                      </span>{' '}
                      of <span className="font-semibold text-slate-700">{filteredBookings.length}</span>
                      {searchQuery ? ` matching (out of ${totalLrsCount} LRs)` : ' LRs'}
                    </span>
                    {totalPages > 1 && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={safePage <= 1}
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          className="h-7 px-2 text-xs border-slate-200 shadow-none"
                        >
                          <ChevronLeft className="w-3.5 h-3.5 mr-0.5" /> Prev
                        </Button>
                        <span className="px-2 font-medium text-slate-700 tabular-nums">
                          Page {safePage} / {totalPages}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={safePage >= totalPages}
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          className="h-7 px-2 text-xs border-slate-200 shadow-none"
                        >
                          Next <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Remarks Compact Strip */}
            <div className="mt-3 border border-slate-200/90 rounded-lg px-3.5 py-2 bg-slate-50/50 flex items-center gap-2 text-xs print:mt-4 print:rounded-md print:border-slate-300 print:bg-slate-50/60 print:px-3 print:py-2">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider shrink-0">Remarks:</span>
              <span className="text-slate-700 font-medium">
                {challan.remark && challan.remark.trim().toLowerCase() !== 'no reamrks' ? challan.remark : 'No remarks'}
              </span>
            </div>

            {/* Print Summary & Freight Settlement (Print Only, Above Signatures) */}
            {(() => {
              const collectTotal = totals.paid + totals.toPay;
              const truckFreightVal = Number(challan.truckFreight) || 0;
              const advanceVal = Number(challan.advanceAmount) || 0;
              const balanceVal = Math.max(0, truckFreightVal - advanceVal);
              return (
                <div className="hidden print:block print-summary-box mt-3 border border-slate-300 rounded-md overflow-hidden text-slate-800 break-inside-avoid">
                  <div className="print-summary-words px-3 py-1.5 border-b border-slate-200 bg-slate-50/70">
                    <span className="font-semibold text-slate-500">In Words: </span>
                    <span className="font-semibold text-slate-900">{amountToWords(collectTotal)}</span>
                  </div>
                  <div className="px-3 py-1.5 border-b border-slate-200 flex flex-wrap items-center gap-x-2 tabular-nums">
                    <span>
                      Paid : <strong className="text-emerald-700">{totals.paid}</strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span>
                      ToPay : <strong className="text-orange-700">{totals.toPay}</strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span className="font-bold text-slate-900">
                      TOTAL = <span className="text-brand-primary">{collectTotal}</span>
                    </span>
                  </div>
                  <div className="px-3 py-1.5 flex flex-wrap items-center gap-x-2 tabular-nums">
                    <span>
                      Truck Freight : <strong className="text-slate-900">{truckFreightVal > 0 ? truckFreightVal : ''}</strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span>
                      Advance : <strong className="text-slate-900">{advanceVal > 0 ? advanceVal : ''}</strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span>
                      Balance : <strong className="text-slate-900">{balanceVal}</strong>
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Signatures block (Print Only) */}
            <div className="hidden print:grid grid-cols-3 gap-6 mt-8 pt-6 border-t border-slate-200 text-center text-[11px] font-semibold text-slate-700 break-inside-avoid">
              <div className="pt-10">
                <div className="w-40 mx-auto border-b border-slate-300 mb-1.5"></div>
                <span className="uppercase tracking-wider text-slate-600">Driver&apos;s Signature</span>
              </div>
              <div className="pt-10">
                <div className="w-40 mx-auto border-b border-slate-300 mb-1.5"></div>
                <span className="uppercase tracking-wider text-slate-600">Loaded By</span>
              </div>
              <div className="pt-10">
                <div className="w-40 mx-auto border-b border-slate-300 mb-1.5"></div>
                <span className="uppercase text-brand-primary tracking-wider">For {logisticName}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Zoomed QR Code Modal */}
      {qrZoomOpen && challan?._id && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 print:hidden"
          onClick={() => setQrZoomOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="text-left">
                <h3 className="text-base font-bold text-slate-900">Challan Receive QR</h3>
                <p className="text-xs text-slate-500">
                  {challan.branch?.code || 'GL'}-{challan.challanNumber} •{' '}
                  {challan.memoDestinationBranch?.name || 'Destination'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrZoomOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="inline-flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-xl p-4">
              <QRCodeSVG
                value={`${typeof window !== 'undefined' ? window.location.origin : ''}/qr-receive/${challan._id}`}
                size={220}
                level="M"
              />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 mt-3">
                Scan at Destination Branch
              </span>
            </div>

            <div className="flex justify-end">
              <Button type="button" variant="outline" size="sm" onClick={() => setQrZoomOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}



