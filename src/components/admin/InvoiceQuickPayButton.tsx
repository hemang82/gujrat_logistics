'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { IndianRupee, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ThemeSelect } from '@/components/ui/theme-select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

import { isInvoiceCurrentMonth } from '@/lib/invoiceStatusUtils';

interface InvoiceQuickPayProps {
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  grandTotal: number;
  amountPaid: number;
  status: string;
  invoiceDate?: string | Date | null;
  variant?: 'button' | 'icon';
  onSuccess?: () => void;
}

const formatCurrency = (n: number) =>
  `₹${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function InvoiceQuickPayButton({
  invoiceId,
  invoiceNumber,
  clientName,
  grandTotal,
  amountPaid,
  status,
  invoiceDate,
  variant = 'button',
  onSuccess,
}: InvoiceQuickPayProps) {
  const router = useRouter();
  const balanceDue = Math.max(0, (Number(grandTotal) || 0) - (Number(amountPaid) || 0));
  const isCurrentMonth = isInvoiceCurrentMonth(invoiceDate);

  const [open, setOpen] = useState(false);
  const [receiveAmount, setReceiveAmount] = useState(String(balanceDue));
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [paymentNote, setPaymentNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (status === 'paid' && balanceDue <= 0) {
    return variant === 'icon' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded">
        <CheckCircle2 className="w-3 h-3" /> Paid
      </span>
    ) : null;
  }

  const newTotalPaid = (Number(amountPaid) || 0) + (Number(receiveAmount) || 0);
  const newBalance = Math.max(0, (Number(grandTotal) || 0) - newTotalPaid);
  const willBePaid = newTotalPaid >= (Number(grandTotal) || 0) && (Number(grandTotal) || 0) > 0;

  const handleOpen = () => {
    setReceiveAmount(String(balanceDue > 0 ? balanceDue : grandTotal));
    setPaymentMode('Cash');
    setPaymentNote('');
    setOpen(true);
  };

  const handleConfirm = async () => {
    const amt = Number(receiveAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error('Please enter a valid payment amount');
      return;
    }

    setIsSubmitting(true);
    try {
      const updatedPaid = Math.min(Number(grandTotal) || newTotalPaid, (Number(amountPaid) || 0) + amt);
      const res = await fetch(`/api/admin/invoices/${invoiceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountPaid: updatedPaid,
          paymentMode,
          paymentNote: paymentNote.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to update payment');

      toast.success(
        updatedPaid >= grandTotal
          ? `Invoice ${invoiceNumber} marked as Paid!`
          : `Payment of ${formatCurrency(amt)} recorded on ${invoiceNumber}`
      );
      setOpen(false);
      if (onSuccess) onSuccess();
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Error recording payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {variant === 'icon' ? (
        <button
          type="button"
          onClick={handleOpen}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors cursor-pointer"
          title="Record Payment / Mark Paid"
        >
          <IndianRupee className="w-3 h-3" /> Pay
        </button>
      ) : (
        <Button
          type="button"
          onClick={handleOpen}
          className="h-8 px-3 rounded-[5px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" /> Record Payment
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[420px] rounded-[8px] border border-slate-200 bg-white p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Confirm Invoice Payment
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Record payment for <span className="font-mono font-bold text-brand-primary">{invoiceNumber}</span> — {clientName}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-[5px] border border-slate-200 bg-slate-50/70">
                <p className="text-[11px] font-semibold text-slate-500">Grand Total</p>
                <p className="font-bold text-slate-900 tabular-nums mt-0.5">{formatCurrency(grandTotal)}</p>
              </div>
              <div className="p-2.5 rounded-[5px] border border-emerald-200 bg-emerald-50/60">
                <p className="text-[11px] font-semibold text-emerald-700">Already Paid</p>
                <p className="font-bold text-emerald-700 tabular-nums mt-0.5">{formatCurrency(amountPaid)}</p>
              </div>
              <div className={`p-2.5 rounded-[5px] border ${isCurrentMonth ? 'border-sky-200 bg-sky-50/60' : 'border-rose-200 bg-rose-50/60'}`}>
                <p className={`text-[11px] font-semibold ${isCurrentMonth ? 'text-sky-700' : 'text-rose-700'}`}>
                  {isCurrentMonth ? 'Current Bill' : 'Balance Due'}
                </p>
                <p className={`font-bold tabular-nums mt-0.5 ${isCurrentMonth ? 'text-sky-700' : 'text-rose-700'}`}>
                  {formatCurrency(balanceDue)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label className="booking-field-label font-semibold text-slate-800">
                  Receive Amount (₹) <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="number"
                  value={receiveAmount}
                  onChange={(e) => setReceiveAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleConfirm();
                    }
                  }}
                  className="h-9 text-sm font-bold rounded-[5px] border-slate-300/85 tabular-nums"
                  autoFocus
                />
              </div>
              <div className="space-y-1">
                <Label className="booking-field-label font-semibold text-slate-800">
                  Payment Mode
                </Label>
                <ThemeSelect
                  name="paymentMode"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  options={[
                    { value: 'Cash', label: 'Cash' },
                    { value: 'UPI / Bank', label: 'UPI / Bank' },
                    { value: 'Cheque', label: 'Cheque' },
                  ]}
                  className="!h-9 text-xs font-semibold rounded-[5px]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="booking-field-label font-semibold text-slate-800">
                Reference / Note (Optional)
              </Label>
              <Input
                type="text"
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
                placeholder="e.g. 1st installment, UPI Ref #1234"
                className="h-9 text-xs rounded-[5px] border-slate-300/85"
              />
              <p className="text-[11px] text-slate-500 pt-0.5">
                After this payment: Status will become{' '}
                <strong className={willBePaid ? 'text-emerald-700' : 'text-amber-700'}>
                  {willBePaid ? 'Paid' : 'Partial'}
                </strong>{' '}
                (Remaining: {formatCurrency(newBalance)})
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setOpen(false)}
                className="h-9 px-4 rounded-[5px] border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirm}
                className="h-9 px-4 rounded-[5px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer gap-1.5"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {willBePaid ? 'Confirm & Mark Paid' : 'Confirm Partial Payment'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
