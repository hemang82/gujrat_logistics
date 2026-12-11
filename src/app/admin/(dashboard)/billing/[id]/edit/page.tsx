'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { ThemeSelect } from '@/components/ui/theme-select';
import { advanceToNextField } from '@/lib/form-nav';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { isInvoiceCurrentMonth } from '@/lib/invoiceStatusUtils';

const formatDate = (d: any) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'N/A';
const formatCurrency = (n: any) =>
  `₹${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function EditInvoicePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [isFetching, setIsFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [confirmMerge, setConfirmMerge] = useState(false);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [bookings, setBookings] = useState<any[]>([]);
  const [mergedInvoiceNumbers, setMergedInvoiceNumbers] = useState<string[]>([]);
  const [mergeableInvoices, setMergeableInvoices] = useState<any[]>([]);
  const [selectedMergeId, setSelectedMergeId] = useState('');
  const [addableBookings, setAddableBookings] = useState<any[]>([]);
  const [selectedAddLrId, setSelectedAddLrId] = useState('');
  const [removeLrTarget, setRemoveLrTarget] = useState<any>(null);
  const [formData, setFormData] = useState({
    clientName: '',
    clientPhone: '',
    clientGst: '',
    clientAddress: '',
    invoiceDate: '',
    dueDate: '',
    amountPaid: '0',
    status: 'unpaid',
  });

  useEffect(() => {
    fetch(`/api/admin/invoices/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data?.invoice) throw new Error(data?.error || 'Invoice not found');
        const inv = data.invoice;
        setInvoiceNumber(inv.invoiceNumber || '');
        setBookings(Array.isArray(inv.bookings) ? inv.bookings : []);
        setMergedInvoiceNumbers(Array.isArray(inv.mergedInvoiceNumbers) ? inv.mergedInvoiceNumbers : []);
        setMergeableInvoices(Array.isArray(data.mergeableInvoices) ? data.mergeableInvoices : []);
        setAddableBookings(Array.isArray(data.addableBookings) ? data.addableBookings : []);
        setFormData({
          clientName: inv.clientName || '',
          clientPhone: inv.clientPhone || '',
          clientGst: inv.clientGst || '',
          clientAddress: inv.clientAddress || '',
          invoiceDate: inv.invoiceDate ? new Date(inv.invoiceDate).toISOString().slice(0, 10) : '',
          dueDate: inv.dueDate ? new Date(inv.dueDate).toISOString().slice(0, 10) : '',
          amountPaid: String(inv.amountPaid ?? 0),
          status: inv.status || 'unpaid',
        });
      })
      .catch((err) => {
        toast.error(err.message || 'Failed to load invoice');
        router.push('/admin/reports/invoice');
      })
      .finally(() => setIsFetching(false));
  }, [id, router]);

  const grandTotal = bookings.reduce((sum, b) => sum + (Number(b?.charges?.totalAmount) || 0), 0);
  const balanceDue = Math.max(0, grandTotal - (Number(formData.amountPaid) || 0));
  const chargeBreakdown = bookings.reduce(
    (acc, b) => {
      const c = b?.charges || {};
      acc.freight += Number(c.freightAmount) || 0;
      acc.pf += Number(c.pf) || 0;
      acc.hamali += Number(c.hamali) || 0;
      acc.ddCharge += Number(c.ddCharge) || 0;
      acc.localCollection += Number(c.localCollection) || 0;
      acc.biltyCharge += Number(c.biltyCharge) || 0;
      acc.gst += Number(c.gstAmount) || 0;
      return acc;
    },
    { freight: 0, pf: 0, hamali: 0, ddCharge: 0, localCollection: 0, biltyCharge: 0, gst: 0 }
  );

  const saveInvoice = useCallback(async () => {
    if (!formData.clientName.trim()) {
      toast.error('Client Name is required');
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/invoices/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          amountPaid: Number(formData.amountPaid) || 0,
          bookings: bookings.map((b) => b._id),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to update invoice');
      toast.success('Invoice updated successfully!');
      router.push(`/admin/billing/${id}`);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Error updating invoice');
    } finally {
      setIsSaving(false);
    }
  }, [formData, bookings, id, router]);

  const handleMergeInvoice = async () => {
    if (!selectedMergeId) {
      toast.error('Please select an invoice to merge');
      return;
    }
    if (!confirmMerge) {
      setConfirmMerge(true);
      return;
    }
    setIsMerging(true);
    try {
      const res = await fetch(`/api/admin/invoices/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceInvoiceId: selectedMergeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to merge invoice');
      const updated = data.invoice;
      setBookings(Array.isArray(updated?.bookings) ? updated.bookings : []);
      setMergedInvoiceNumbers(Array.isArray(updated?.mergedInvoiceNumbers) ? updated.mergedInvoiceNumbers : []);
      setMergeableInvoices(Array.isArray(data.mergeableInvoices) ? data.mergeableInvoices : []);
      setFormData((p) => ({
        ...p,
        amountPaid: String(updated?.amountPaid ?? p.amountPaid),
        status: updated?.status || p.status,
      }));
      setSelectedMergeId('');
      setConfirmMerge(false);
      toast.success(data.message || 'Invoices merged successfully!');
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Error merging invoices');
    } finally {
      setIsMerging(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!isSaving) saveInvoice();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saveInvoice, isSaving]);

  if (isFetching) {
    return (
      <div className="p-12 flex items-center justify-center text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-brand-primary" />
        <span className="text-sm font-medium">Loading invoice...</span>
      </div>
    );
  }

  return (
    <div className="w-full pb-6 space-y-4">
      <div className="flex items-center justify-between gap-3 bg-white px-4 py-3 rounded-[5px] border border-slate-200/90">
        <div className="flex items-center gap-3">
          <Link href={`/admin/billing/${id}`}>
            <Button type="button" variant="outline" className="h-9 w-9 p-0 rounded-[5px] border-slate-200 text-slate-600 cursor-pointer">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900">
              Edit Invoice <span className="font-mono text-brand-primary">{invoiceNumber}</span>
            </h1>
            <p className="text-[11px] text-slate-500">Update party details, payment &amp; attached LRs</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-[11px] font-medium text-slate-400">
          <span>Enter Next Field</span>
          <span>•</span>
          <span>Ctrl + S Save</span>
        </div>
      </div>

      <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
        <div className="bg-white border border-slate-200/90 rounded-[5px] p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="booking-field-label font-semibold text-slate-800">Client Name <span className="text-red-500">*</span></Label>
              <Input
                value={formData.clientName}
                onChange={(e) => setFormData((p) => ({ ...p, clientName: e.target.value }))}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); advanceToNextField(e.currentTarget); } }}
                className="h-10 text-sm rounded-[5px] border-slate-300/85"
              />
            </div>
            <div className="space-y-1">
              <Label className="booking-field-label font-semibold text-slate-800">Client Phone</Label>
              <Input
                value={formData.clientPhone}
                onChange={(e) => setFormData((p) => ({ ...p, clientPhone: e.target.value }))}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); advanceToNextField(e.currentTarget); } }}
                className="h-10 text-sm rounded-[5px] border-slate-300/85"
              />
            </div>
            <div className="space-y-1">
              <Label className="booking-field-label font-semibold text-slate-800">Client GSTIN</Label>
              <Input
                value={formData.clientGst}
                onChange={(e) => setFormData((p) => ({ ...p, clientGst: e.target.value.toUpperCase() }))}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); advanceToNextField(e.currentTarget); } }}
                className="h-10 text-sm font-mono rounded-[5px] border-slate-300/85"
              />
            </div>
            <div className="space-y-1">
              <Label className="booking-field-label font-semibold text-slate-800">Client Address</Label>
              <Input
                value={formData.clientAddress}
                onChange={(e) => setFormData((p) => ({ ...p, clientAddress: e.target.value }))}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); advanceToNextField(e.currentTarget); } }}
                className="h-10 text-sm rounded-[5px] border-slate-300/85"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="space-y-1">
              <Label className="booking-field-label font-semibold text-slate-800">Invoice Date</Label>
              <DatePicker
                value={formData.invoiceDate}
                onChange={(date) => setFormData((p) => ({ ...p, invoiceDate: date }))}
                className="!h-10 rounded-[5px] border-slate-300/85 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="booking-field-label font-semibold text-slate-800">Due Date</Label>
              <DatePicker
                value={formData.dueDate}
                onChange={(date) => setFormData((p) => ({ ...p, dueDate: date }))}
                className="!h-10 rounded-[5px] border-slate-300/85 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="booking-field-label font-semibold text-slate-800">Amount Paid (₹)</Label>
              <Input
                type="number"
                value={formData.amountPaid}
                onChange={(e) => {
                  const val = e.target.value;
                  const num = Number(val) || 0;
                  const nextStatus =
                    num >= grandTotal && grandTotal > 0 ? 'paid' : num > 0 ? 'partial' : 'unpaid';
                  setFormData((p) => ({ ...p, amountPaid: val, status: nextStatus }));
                }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); advanceToNextField(e.currentTarget); } }}
                className="h-10 text-sm font-bold rounded-[5px] border-slate-300/85 tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <Label className="booking-field-label font-semibold text-slate-800">Status</Label>
              <ThemeSelect
                name="status"
                value={formData.status}
                onChange={(e: any) => {
                  const nextStatus = e.target.value;
                  setFormData((p) => ({
                    ...p,
                    status: nextStatus,
                    amountPaid:
                      nextStatus === 'paid'
                        ? String(grandTotal)
                        : nextStatus === 'unpaid'
                        ? '0'
                        : p.amountPaid,
                  }));
                }}
                options={[
                  { value: 'unpaid', label: isInvoiceCurrentMonth(formData.invoiceDate) ? 'Running (Current Month)' : 'Unpaid' },
                  { value: 'partial', label: 'Partial' },
                  { value: 'paid', label: 'Paid' },
                ]}
                className="h-10 rounded-[5px] border-slate-300/85 text-sm"
              />
            </div>
          </div>

          {/* Add Unbilled LR & Merge Invoice Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Add Individual LR */}
            <div className="p-3 rounded-[5px] border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800">Add Unbilled LR</p>
                <p className="text-[11px] text-slate-500">Add any unbilled LR directly into {invoiceNumber}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="w-56 sm:w-64">
                  <ThemeSelect
                    name="addLrId"
                    value={selectedAddLrId}
                    onChange={(e: any) => setSelectedAddLrId(e.target.value)}
                    options={[
                      { value: '', label: addableBookings.length > 0 ? 'Select Unbilled LR...' : 'No Unbilled LRs' },
                      ...addableBookings.map((b) => ({
                        value: b._id,
                        label: `LR-${b.lrNumber} • ${b.consignor?.name || 'N/A'} (${formatCurrency(b.charges?.totalAmount)})`,
                      })),
                    ]}
                    className="h-10 rounded-[5px] border-slate-300/85 text-sm bg-white"
                  />
                </div>
                <Button
                  type="button"
                  disabled={!selectedAddLrId}
                  onClick={() => {
                    const lr = addableBookings.find((b) => b._id === selectedAddLrId);
                    if (!lr) return;
                    if (!bookings.some((b) => b._id === lr._id)) {
                      setBookings((prev) => [...prev, lr]);
                    }
                    setAddableBookings((prev) => prev.filter((b) => b._id !== lr._id));
                    setSelectedAddLrId('');
                    toast.success(`LR-${lr.lrNumber} added — click Save Changes to confirm`);
                  }}
                  className="h-10 px-3.5 rounded-[5px] bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  + Add LR
                </Button>
              </div>
            </div>

            {/* Merge Another Invoice */}
            <div className="p-3 rounded-[5px] border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800">Merge Another Invoice</p>
                <p className="text-[11px] text-slate-500">Combine another Unpaid/Partial invoice&apos;s LRs into {invoiceNumber}</p>
                {mergedInvoiceNumbers.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                    <span className="text-[11px] font-semibold text-slate-500">Already Merged:</span>
                    {mergedInvoiceNumbers.map((invNo) => (
                      <span key={invNo} className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-mono font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                        {invNo}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="w-56 sm:w-64">
                  <ThemeSelect
                    name="mergeInvoiceId"
                    value={selectedMergeId}
                    onChange={(e: any) => {
                      setSelectedMergeId(e.target.value);
                      setConfirmMerge(false);
                    }}
                    options={[
                      { value: '', label: mergeableInvoices.length > 0 ? 'Select Invoice to Merge...' : 'No other Unpaid Invoices' },
                      ...mergeableInvoices.map((m) => ({
                        value: m._id,
                        label: `${m.invoiceNumber} — ${m.clientName} (${m.bookings?.length || 0} LRs • ${formatCurrency(m.grandTotal)})`,
                      })),
                    ]}
                    className="h-10 rounded-[5px] border-slate-300/85 text-sm bg-white"
                  />
                </div>
                <Button
                  type="button"
                  disabled={!selectedMergeId || isMerging}
                  onClick={handleMergeInvoice}
                  variant={confirmMerge ? 'destructive' : 'outline'}
                  className={`h-10 px-3.5 rounded-[5px] text-xs font-semibold shrink-0 cursor-pointer ${
                    confirmMerge ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'border-brand-primary text-brand-primary hover:bg-brand-primary/10'
                  }`}
                >
                  {isMerging ? 'Merging...' : confirmMerge ? 'Confirm Merge?' : '+ Merge'}
                </Button>
              </div>
            </div>
          </div>

          {/* Attached LRs + Vertical Financials Side-by-Side (LR Details Style) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start mt-2">
            <div className="lg:col-span-8 border border-slate-300/90 rounded-[5px] overflow-hidden bg-white">
              <div className="px-3.5 py-2 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Attached LRs ({bookings.length})</span>
                <span>Grand Total: {formatCurrency(grandTotal)} • Balance: {formatCurrency(balanceDue)}</span>
              </div>
              <table className="w-full text-left text-[13px] border-collapse">
                <thead>
                  <tr className="bg-slate-50/60 border-b border-slate-200 text-xs font-bold text-slate-600 divide-x divide-slate-200/60">
                    <th className="py-2 px-3">LR No</th>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Consignee</th>
                    <th className="py-2 px-3 text-right">Total</th>
                    <th className="py-2 px-3 w-16 text-center">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => (
                    <tr key={b._id} className="divide-x divide-slate-100 hover:bg-slate-50/50">
                      <td className="py-2 px-3 font-semibold text-brand-primary">LR-{b.lrNumber}</td>
                      <td className="py-2 px-3 text-slate-600 tabular-nums">{formatDate(b.bookingDate)}</td>
                      <td className="py-2 px-3 text-slate-700">{b.consignee?.name || 'N/A'}</td>
                      <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatCurrency(b.charges?.totalAmount)}</td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => setRemoveLrTarget(b)}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                          title="Remove LR from Invoice"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Live Vertical Financials Table */}
            <div className="lg:col-span-4 border border-slate-300/90 rounded-[5px] overflow-hidden bg-white">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-1.5 px-3 text-slate-600 font-medium">Freight Amount</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.freight)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-600 font-medium">PF Charges</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.pf)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-600 font-medium">Labour (Hamali)</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.hamali)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-600 font-medium">DD Charge</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.ddCharge)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-600 font-medium">Local Collection</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.localCollection)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-600 font-medium">Bilty Charge</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.biltyCharge)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-600 font-medium">GST Amount</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.gst)}</td>
                  </tr>
                  <tr className="bg-emerald-50/80 border-t border-emerald-200">
                    <td className="py-2 px-3 font-bold text-emerald-900 text-xs">Grand Total</td>
                    <td className="py-2 px-3 text-right font-extrabold text-sm text-emerald-800 tabular-nums">{formatCurrency(grandTotal)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Link href={`/admin/billing/${id}`}>
              <Button type="button" variant="outline" className="h-10 px-4 rounded-[5px] border-slate-300/85 text-sm font-semibold cursor-pointer">
                Cancel
              </Button>
            </Link>
            <Button
              type="button"
              disabled={isSaving}
              onClick={saveInvoice}
              className="h-10 px-5 rounded-[5px] bg-brand-primary hover:bg-brand-primary-dark text-white text-sm font-semibold cursor-pointer gap-1.5"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        isOpen={!!removeLrTarget}
        onClose={() => setRemoveLrTarget(null)}
        onConfirm={() => {
          if (removeLrTarget) {
            setBookings((prev) => prev.filter((x) => x._id !== removeLrTarget._id));
            setAddableBookings((prev) => [removeLrTarget, ...prev]);
            toast.info(`LR-${removeLrTarget.lrNumber} removed — click Save Changes to confirm`);
          }
          setRemoveLrTarget(null);
        }}
        title="Remove LR from Invoice?"
        description={`Remove LR-${removeLrTarget?.lrNumber || ''} from invoice ${invoiceNumber}? It will become unbilled again after saving.`}
        confirmText="Yes, Remove LR"
        variant="danger"
      />
    </div>
  );
}
