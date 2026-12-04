'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Copy, Check, ExternalLink, FileCheck2, Loader2, Truck, X } from 'lucide-react';

interface ManualCewbModalProps {
  challan: any | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function ManualCewbModal({ challan, onClose, onSaved }: ManualCewbModalProps) {
  const [cewbNo, setCewbNo] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (challan) {
      setCewbNo(challan.cewbNo || '');
      setCopied(false);
    }
  }, [challan]);

  if (!challan) return null;

  // Collect all unique E-Way Bill numbers from LRs loaded on this Challan
  const ewbNumbers: string[] = Array.from(
    new Set(
      (challan.bookings || [])
        .flatMap((b: any) => (b?.ewayBillNo || '').split(','))
        .map((s: string) => s.trim())
        .filter(Boolean)
    )
  );

  const handleCopyEwbs = () => {
    if (ewbNumbers.length === 0) return;
    navigator.clipboard.writeText(ewbNumbers.join(', '));
    setCopied(true);
    toast.success(`Copied ${ewbNumbers.length} E-Way Bill(s)! Paste on ewaybillgst.gov.in`);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = cewbNo.trim();
    if (!/^\d{12}$/.test(trimmed)) {
      toast.error('Please enter a valid 12-digit numeric CEWB Number');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/challans/${challan._id}/cewb`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cewbNo: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save CEWB');
      toast.success(data.message || 'CEWB reference number saved!');
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save CEWB number');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px] animate-in fade-in duration-150"
      onClick={() => !isSaving && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-300/90 w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Save CEWB Reference</h3>
              <p className="text-[11px] text-slate-500">
                Enter CEWB No. generated from Govt Portal
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => !isSaving && onClose()}
            disabled={isSaving}
            className="h-8 w-8 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="p-4 space-y-3.5">
          {/* Challan Summary */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3 space-y-1.5 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">Challan No:</span>
              <span className="font-bold text-brand-primary uppercase">
                {challan.branch?.code || 'GL'}-{challan.challanNumber}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">Vehicle:</span>
              <span className="font-semibold text-slate-800 flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-slate-400" />
                {challan.truckNo?.vehicleNumber || challan.truckNo || 'Not Assigned'}
              </span>
            </div>
          </div>

          {/* Loaded LR E-Way Bills Helper */}
          <div className="border border-slate-200/90 rounded-xl p-3 space-y-2 bg-white">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                LR E-Way Bills ({ewbNumbers.length})
              </span>
              <div className="flex items-center gap-1.5">
                {ewbNumbers.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyEwbs}
                    className="h-6 px-2 rounded-md bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copied ? 'Copied' : 'Copy All'}
                  </button>
                )}
                <a
                  href="https://ewaybillgst.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-6 px-2 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  Portal <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
            {ewbNumbers.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                {ewbNumbers.map((ewb) => (
                  <span
                    key={ewb}
                    className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px] font-medium border border-slate-200/80"
                  >
                    {ewb}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">No E-Way Bill numbers attached to LRs in this challan.</p>
            )}
          </div>

          {/* Manual CEWB Number Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                Consolidated E-Way Bill (CEWB) No.
              </label>
              <span className={`text-[11px] font-semibold tabular-nums ${cewbNo.length === 12 ? 'text-emerald-600' : 'text-slate-400'}`}>
                {cewbNo.length}/12 digits
              </span>
            </div>
            <Input
              autoFocus
              type="text"
              inputMode="numeric"
              maxLength={12}
              value={cewbNo}
              onChange={(e) => setCewbNo(e.target.value.replace(/\D/g, '').slice(0, 12))}
              placeholder="Enter 12-digit CEWB No."
              className="h-9 text-sm font-mono font-semibold border-slate-300/90 rounded-lg shadow-none"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
              className="h-8.5 px-4 rounded-lg text-xs font-semibold border-slate-300 shadow-none"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving || !/^\d{12}$/.test(cewbNo)}
              className="h-8.5 px-4 bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold rounded-lg shadow-none flex items-center gap-1.5"
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save CEWB No.
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
