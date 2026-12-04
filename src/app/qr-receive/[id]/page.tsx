'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import {
  CheckCircle2,
  MapPin,
  Truck,
  Package,
  AlertTriangle,
  Loader2,
  Lock,
  RefreshCw,
  ArrowRight,
  UserCheck,
  Clock,
  FileText,
  XCircle,
  ShieldCheck,
  Phone,
  Building2,
} from 'lucide-react';

interface ChallanSummary {
  _id: string;
  challanNumber: string;
  displayChallanNo: string;
  challanDate: string;
  status: string;
  isAlreadyReceived: boolean;
  isPendingLorryHire?: boolean;
  isCancelled: boolean;
  inTransitAt?: string | null;
  lorryHireVoucherNo?: string | null;
  fromBranch: string;
  toBranch: string;
  vehicleNumber: string;
  driverName: string;
  driverPhone?: string;
  companyName: string;
  companyLogo?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyGstin?: string;
  lrCount: number;
  totalPackages: number;
  totalWeight: number;
  receiveMethod: string | null;
  receivedAt: string | null;
  receivedByName: string | null;
  receiveLocation: {
    lat: number;
    lng: number;
    accuracy?: number;
    capturedAt?: string;
  } | null;
}

interface LrDetail {
  _id: string;
  lrNumber: string;
  consignorName: string;
  consigneeName: string;
  packages: number;
  weight: number;
  description: string;
  deliveryType: string;
  pvtMarka?: string;
  station?: string;
}

type GpsState =
  | { status: 'detecting' }
  | { status: 'verified'; lat: number; lng: number; accuracy?: number }
  | { status: 'unavailable'; reason: string };

const MICRO_LABEL: React.CSSProperties = { fontSize: '10px', lineHeight: '14px' };
const SUB_TEXT: React.CSSProperties = { fontSize: '11.5px', lineHeight: '16px' };

export default function PublicQrReceivePage() {
  const params = useParams<{ id: string }>();
  const challanId = params?.id;

  const [loading, setLoading] = useState(true);
  const [challan, setChallan] = useState<ChallanSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [gps, setGps] = useState<GpsState>({ status: 'detecting' });
  const [pin, setPin] = useState('');
  const [receivedByName, setReceivedByName] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [verifiedLrs, setVerifiedLrs] = useState<LrDetail[] | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [justConfirmed, setJustConfirmed] = useState(false);

  const requestGps = useCallback(() => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setGps({ status: 'unavailable', reason: 'GPS not supported on this device' });
      return;
    }

    setGps({ status: 'detecting' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({
          status: 'verified',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        });
      },
      (err) => {
        const msg =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied'
            : err.code === err.TIMEOUT
            ? 'Location timed out'
            : 'Location unavailable';
        setGps({ status: 'unavailable', reason: msg });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    requestGps();
  }, [requestGps]);

  useEffect(() => {
    if (!challanId) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/public/challan-receive/${challanId}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setLoadError(data.error || 'Challan not found');
        } else {
          setChallan(data.challan);
        }
      } catch {
        if (!cancelled) setLoadError('Network error while loading Challan');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [challanId]);

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    if (!/^\d{4}$/.test(pin.trim())) {
      setActionError('Please enter the 4-digit Receiving PIN');
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch(`/api/public/challan-receive/${challanId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          pin: pin.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.challan) setChallan(data.challan);
        setActionError(data.error || 'Invalid PIN');
        return;
      }

      if (data.challan) setChallan(data.challan);
      setVerifiedLrs(data.lrs || []);
    } catch {
      setActionError('Network error. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleConfirmReceive = async () => {
    setActionError(null);
    setConfirming(true);
    try {
      const payload: Record<string, unknown> = {
        action: 'confirm',
        pin: pin.trim(),
        receivedByName: receivedByName.trim(),
      };
      if (gps.status === 'verified') {
        payload.lat = gps.lat;
        payload.lng = gps.lng;
        payload.accuracy = gps.accuracy;
      }

      const res = await fetch(`/api/public/challan-receive/${challanId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.challan) setChallan(data.challan);
        setActionError(data.error || 'Failed to confirm receipt');
        return;
      }

      setChallan(data.challan);
      setVerifiedLrs(null);
      setConfirmModalOpen(false);
      setJustConfirmed(true);
    } catch {
      setActionError('Network error. Please try again.');
    } finally {
      setConfirming(false);
    }
  };

  const handleCancelReview = () => {
    setVerifiedLrs(null);
    setActionError(null);
    setPin('');
  };

  const formatDate = (iso?: string | null) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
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

  const companyInitials = (challan?.companyName || 'TL')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 px-3 py-4 sm:py-8 flex flex-col items-center">
      <div className="w-full max-w-lg space-y-3">
        {/* Loading State */}
        {loading && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 shadow-xs flex flex-col items-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-teal-700" />
            <p style={SUB_TEXT} className="text-slate-500 font-medium">
              Loading Dispatch Memo...
            </p>
          </div>
        )}

        {/* Load Error */}
        {!loading && loadError && (
          <div className="bg-white rounded-2xl border border-red-200 p-6 shadow-xs text-center space-y-2">
            <AlertTriangle className="w-9 h-9 text-red-500 mx-auto" />
            <h2 className="text-sm font-bold text-slate-900">Unable to Load Memo</h2>
            <p style={SUB_TEXT} className="text-slate-600">{loadError}</p>
          </div>
        )}

        {/* Main Content */}
        {!loading && challan && (
          <>
            {/* 1. Premium Transport Company Header Card (Matches Challan Print Identity) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="bg-gradient-to-r from-teal-800 to-teal-700 px-4 py-2 flex items-center justify-between text-white">
                <span style={MICRO_LABEL} className="font-bold uppercase tracking-widest opacity-90">
                  Dispatch Challan • QR Receive
                </span>
                <span className="px-2 py-0.5 rounded bg-white/15 font-bold tracking-wide tabular-nums" style={MICRO_LABEL}>
                  #{challan.displayChallanNo}
                </span>
              </div>

              <div className="p-4 flex items-start gap-3">
                {challan.companyLogo ? (
                  <img
                    src={challan.companyLogo}
                    alt={challan.companyName}
                    className="w-12 h-12 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-teal-700 text-white font-extrabold text-base flex items-center justify-center shrink-0 tracking-tight">
                    {companyInitials}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h1 className="text-base font-extrabold text-slate-900 uppercase tracking-tight leading-snug truncate">
                    {challan.companyName}
                  </h1>
                  {challan.companyAddress && (
                    <p style={SUB_TEXT} className="text-slate-600 mt-0.5 leading-snug flex items-start gap-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{challan.companyAddress}</span>
                    </p>
                  )}
                  <div style={MICRO_LABEL} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 font-semibold mt-1.5">
                    {challan.companyPhone && (
                      <a href={`tel:${challan.companyPhone}`} className="inline-flex items-center gap-1 text-teal-700 hover:underline">
                        <Phone className="w-3 h-3" />
                        {challan.companyPhone}
                      </a>
                    )}
                    {challan.companyGstin && <span>GSTIN: {challan.companyGstin}</span>}
                  </div>
                </div>
              </div>

              {/* Dispatch Summary Strip */}
              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span style={MICRO_LABEL} className="block uppercase font-semibold text-slate-400">
                      Challan No
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {challan.displayChallanNo}
                    </span>
                  </div>
                  <div className="text-center">
                    <span style={MICRO_LABEL} className="block uppercase font-semibold text-slate-400">
                      Dispatch Date
                    </span>
                    <span style={SUB_TEXT} className="font-bold text-slate-800 tabular-nums">
                      {new Date(challan.challanDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="text-right">
                    <span style={MICRO_LABEL} className="block uppercase font-semibold text-slate-400">
                      Status
                    </span>
                    {challan.isAlreadyReceived ? (
                      <span style={MICRO_LABEL} className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                        Received
                      </span>
                    ) : challan.isPendingLorryHire ? (
                      <span style={MICRO_LABEL} className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                        Lorry Pending
                      </span>
                    ) : (
                      <span style={MICRO_LABEL} className="inline-block px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold">
                        In Transit
                      </span>
                    )}
                  </div>
                </div>

                {/* Route Strip */}
                <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span style={MICRO_LABEL} className="block uppercase font-semibold text-slate-400">
                      From Branch
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-slate-900 truncate block">
                      {challan.fromBranch}
                    </span>
                  </div>
                  <div className="w-7 h-7 rounded-full bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
                    <ArrowRight className="w-3.5 h-3.5 text-teal-700" />
                  </div>
                  <div className="min-w-0 text-right">
                    <span style={MICRO_LABEL} className="block uppercase font-semibold text-slate-400">
                      To Destination
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-teal-700 truncate block">
                      {challan.toBranch}
                    </span>
                  </div>
                </div>

                {/* Truck & Load Row */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2 flex items-center gap-2 min-w-0">
                    <Truck className="w-4 h-4 text-slate-500 shrink-0" />
                    <div className="min-w-0">
                      <span style={MICRO_LABEL} className="block uppercase font-semibold text-slate-400">
                        Vehicle &amp; Driver
                      </span>
                      <span style={SUB_TEXT} className="font-bold text-slate-900 block truncate">
                        {challan.vehicleNumber}
                      </span>
                      <span style={MICRO_LABEL} className="text-slate-500 block truncate">
                        {challan.driverName}
                        {challan.driverPhone ? ` • ${challan.driverPhone}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2 flex items-center gap-2 min-w-0">
                    <Package className="w-4 h-4 text-slate-500 shrink-0" />
                    <div className="min-w-0">
                      <span style={MICRO_LABEL} className="block uppercase font-semibold text-slate-400">
                        Total Load
                      </span>
                      <span style={SUB_TEXT} className="font-bold text-slate-900 block">
                        {challan.lrCount} LRs • {challan.totalPackages} Pkgs
                      </span>
                      <span style={MICRO_LABEL} className="text-slate-500 block tabular-nums">
                        Weight: {challan.totalWeight} Kg
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* State A: Already Received */}
            {challan.isAlreadyReceived ? (
              <div className="bg-white border border-emerald-200 rounded-2xl shadow-xs overflow-hidden">
                <div className="bg-emerald-50 px-4 py-3.5 border-b border-emerald-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-emerald-950">
                      {justConfirmed ? 'Memo Received Successfully!' : 'Memo Already Received'}
                    </h2>
                    <p style={SUB_TEXT} className="text-emerald-700">
                      All {challan.lrCount} LRs are Ready for Delivery at {challan.toBranch}.
                    </p>
                  </div>
                </div>

                <div className="px-4 py-2 divide-y divide-slate-100" style={SUB_TEXT}>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Received At</span>
                    <span className="font-semibold text-slate-900 tabular-nums">{formatDate(challan.receivedAt)}</span>
                  </div>
                  {challan.inTransitAt && (
                    <div className="py-2 flex justify-between">
                      <span className="text-slate-500">Lorry Hire → Scan</span>
                      <span className="font-bold text-emerald-700">
                        {formatDuration(challan.inTransitAt, challan.receivedAt) || '-'}
                      </span>
                    </div>
                  )}
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Receive Method</span>
                    <span style={MICRO_LABEL} className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold uppercase">
                      {challan.receiveMethod === 'qr' ? 'QR Scan' : 'Manual Office'}
                    </span>
                  </div>
                  {challan.receivedByName && (
                    <div className="py-2 flex justify-between">
                      <span className="text-slate-500">Received By</span>
                      <span className="font-semibold text-slate-900">{challan.receivedByName}</span>
                    </div>
                  )}
                  {challan.receiveLocation && (
                    <div className="py-2 flex justify-between items-center">
                      <span className="text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        GPS Recorded
                      </span>
                      <a
                        href={`https://maps.google.com/?q=${challan.receiveLocation.lat},${challan.receiveLocation.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-semibold text-teal-700 underline"
                      >
                        {challan.receiveLocation.lat.toFixed(5)}, {challan.receiveLocation.lng.toFixed(5)}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ) : challan.isCancelled ? (
              <div className="bg-white border border-red-200 rounded-2xl p-5 text-center space-y-2 shadow-xs">
                <AlertTriangle className="w-9 h-9 text-red-500 mx-auto" />
                <h2 className="text-sm font-bold text-red-900">Challan Cancelled</h2>
                <p style={SUB_TEXT} className="text-red-700">This challan was cancelled and cannot be received.</p>
              </div>
            ) : challan.isPendingLorryHire ? (
              <div className="bg-white border border-amber-200 rounded-2xl p-5 text-center space-y-2.5 shadow-xs">
                <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <h2 className="text-sm font-bold text-amber-950">Lorry Hire Pending — Not Yet In Transit</h2>
                <p style={SUB_TEXT} className="text-amber-800 leading-relaxed">
                  This Challan cannot be scanned or received yet because <strong>Lorry Hire</strong> has not been created.
                  Once Lorry Hire is done and status becomes <strong>In Transit</strong>, scan this QR again.
                </p>
              </div>
            ) : verifiedLrs !== null ? (
              /* Step 2: LR Details Verification (NO PRICES) + Confirm / Cancel */
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-teal-50/70 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
                    <div className="min-w-0">
                      <h2 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        Step 2: Verify LR Goods ({verifiedLrs.length})
                      </h2>
                      <p style={MICRO_LABEL} className="text-slate-500">
                        Check physical packages &amp; items before confirming
                      </p>
                    </div>
                  </div>
                  <span style={MICRO_LABEL} className="px-2 py-0.5 rounded-md bg-teal-100 text-teal-800 font-bold uppercase shrink-0">
                    PIN Verified
                  </span>
                </div>

                {/* LR Cards (No Freight / No Price) */}
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {verifiedLrs.length === 0 ? (
                    <div className="p-6 text-center text-slate-500" style={SUB_TEXT}>
                      No LRs found in this Challan.
                    </div>
                  ) : (
                    verifiedLrs.map((lr, idx) => (
                      <div key={lr._id} className="px-4 py-3 space-y-1.5 hover:bg-slate-50/70">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span style={MICRO_LABEL} className="font-bold text-slate-400 tabular-nums">
                              #{idx + 1}
                            </span>
                            <span className="text-xs sm:text-sm font-extrabold text-teal-700 flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5 shrink-0" />
                              LR-{lr.lrNumber}
                            </span>
                            {lr.pvtMarka && (
                              <span style={MICRO_LABEL} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                                {lr.pvtMarka}
                              </span>
                            )}
                          </div>
                          <span style={MICRO_LABEL} className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-bold shrink-0">
                            {lr.packages} Pkgs • {lr.weight} Kg
                          </span>
                        </div>

                        <p style={SUB_TEXT} className="text-slate-800 font-semibold truncate">
                          {lr.consignorName} <span className="text-slate-400 font-normal">→</span> {lr.consigneeName}
                        </p>

                        <div style={MICRO_LABEL} className="flex flex-wrap items-center justify-between gap-2 text-slate-500">
                          <span className="truncate">
                            <strong className="text-slate-600">Goods:</strong> {lr.description}
                          </span>
                          <span className="font-semibold text-slate-600 shrink-0">
                            {lr.deliveryType}
                            {lr.station ? ` • ${lr.station}` : ''}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {actionError && (
                  <div style={SUB_TEXT} className="mx-4 mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 font-semibold text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {actionError}
                  </div>
                )}

                {/* Confirm & Cancel Buttons */}
                <div className="p-3.5 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={handleCancelReview}
                    className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4 text-slate-500" />
                    Cancel
                  </button>

                  <button
                    type="button"
                    disabled={confirming}
                    onClick={() => setConfirmModalOpen(true)}
                    className="py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Confirm Receive
                  </button>
                </div>
              </div>
            ) : (
              /* Step 1: Enter 4-Digit PIN */
              <form
                onSubmit={handleVerifyPin}
                className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3.5"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                    Step 1: Enter PIN to Verify LRs
                  </span>
                  <span style={MICRO_LABEL} className="font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full uppercase">
                    Step 1 of 2
                  </span>
                </div>

                {/* GPS Status */}
                <div
                  className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                    gps.status === 'verified'
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                      : gps.status === 'detecting'
                      ? 'bg-blue-50/70 border-blue-200 text-blue-800'
                      : 'bg-amber-50/70 border-amber-200 text-amber-800'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {gps.status === 'detecting' ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <MapPin className="w-4 h-4 shrink-0" />
                    )}
                    <div className="min-w-0">
                      {gps.status === 'detecting' && (
                        <p style={SUB_TEXT} className="font-semibold">Detecting GPS Location...</p>
                      )}
                      {gps.status === 'verified' && (
                        <>
                          <p style={SUB_TEXT} className="font-bold">GPS Location Verified</p>
                          <p style={MICRO_LABEL} className="opacity-80 truncate font-mono">
                            {gps.lat.toFixed(5)}, {gps.lng.toFixed(5)}
                            {gps.accuracy ? ` (±${gps.accuracy}m)` : ''}
                          </p>
                        </>
                      )}
                      {gps.status === 'unavailable' && (
                        <>
                          <p style={SUB_TEXT} className="font-bold">GPS Not Shared</p>
                          <p style={MICRO_LABEL} className="opacity-80">{gps.reason}</p>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={requestGps}
                    style={MICRO_LABEL}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-current/20 font-bold flex items-center gap-1 shrink-0 hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry
                  </button>
                </div>

                {/* 4-Digit PIN */}
                <div className="space-y-1.5">
                  <label style={SUB_TEXT} className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                    4-Digit Receiving PIN *
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="w-full text-center text-2xl tracking-[0.6em] font-extrabold py-2.5 rounded-xl border border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none"
                    required
                  />
                  <p style={MICRO_LABEL} className="text-slate-500">
                    PIN verify થયા પછી LR ની વિગતો ખુલશે — ત્યારબાદ Confirm કે Cancel કરી શકાશે.
                  </p>
                </div>

                {/* Optional Receiver Name */}
                <div className="space-y-1">
                  <label style={SUB_TEXT} className="font-semibold text-slate-700 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                    Receiver Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={receivedByName}
                    onChange={(e) => setReceivedByName(e.target.value)}
                    placeholder="e.g. Ramesh / Branch Staff"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-teal-600 outline-none"
                  />
                </div>

                {actionError && (
                  <div style={SUB_TEXT} className="p-2.5 rounded-xl bg-red-50 border border-red-200 font-semibold text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {actionError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={verifying || pin.length !== 4}
                  className="w-full py-3 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {verifying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying PIN...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Verify PIN &amp; View LRs
                    </>
                  )}
                </button>
              </form>
            )}
          </>
        )}
      </div>

      {/* Final Confirmation Modal */}
      {confirmModalOpen && challan && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => !confirming && setConfirmModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-teal-700" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Final Confirmation
                </h3>
                <p style={SUB_TEXT} className="text-slate-600 mt-1 leading-relaxed">
                  Are you sure you want to mark Challan{' '}
                  <strong className="text-slate-900">{challan.displayChallanNo}</strong> and all{' '}
                  <strong className="text-slate-900">{challan.lrCount} LRs</strong> ({challan.totalPackages} Pkgs) as{' '}
                  <strong className="text-teal-700">Received</strong> at {challan.toBranch}?
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={confirming}
                onClick={() => setConfirmModalOpen(false)}
                className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer"
              >
                No, Go Back
              </button>
              <button
                type="button"
                disabled={confirming}
                onClick={handleConfirmReceive}
                className="py-2.5 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {confirming ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Yes, Confirm'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
