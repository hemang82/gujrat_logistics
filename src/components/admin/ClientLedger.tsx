'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Building2, Phone, ArrowLeft, Printer, Download, Mail, ReceiptText, Calendar } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/currencyUtils';

export default function ClientLedger({ client, invoices }: { client: any, invoices: any[] }) {
  const router = useRouter();

  // Calculate Running Balance
  let runningBalance = 0;
  const ledgerEntries = invoices.map(inv => {
    const debit = inv.grandTotal || 0; // Billed Amount
    const credit = inv.amountPaid || 0; // Paid Amount
    runningBalance += (debit - credit);
    
    return {
      ...inv,
      debit,
      credit,
      runningBalance
    };
  });

  const totalBilled = invoices.reduce((acc, inv) => acc + (inv.grandTotal || 0), 0);
  const totalPaid = invoices.reduce((acc, inv) => acc + (inv.amountPaid || 0), 0);
  const currentBalance = Math.max(0, totalBilled - totalPaid);

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0 print:border-none print:shadow-none">
        {/* Line 1: Unified Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="outline"
              onClick={() => router.back()}
              className="h-8 w-8 p-0 rounded-lg border-slate-300/80 text-slate-600 hover:text-brand-primary shrink-0 print:hidden"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight truncate flex items-center gap-2">
                <Building2 className="w-4 h-4 text-brand-primary shrink-0" />
                <span>{client.name} — Ledger</span>
              </h1>
              <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">Statement of Account</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 text-xs font-semibold rounded-lg border-slate-300/80 shadow-none print:hidden"
            onClick={() => window.print()}
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" /> Print Statement
          </Button>
        </div>

        {/* Profile & Financial Summary Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-b border-slate-200 bg-slate-50/50 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="md:col-span-2 p-4 sm:px-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Company Name</span>
              <span className="text-xs font-semibold text-slate-800">{client.name}</span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">GSTIN</span>
              <span className="text-xs font-medium text-slate-700 tabular-nums">{client.gstin || 'N/A'}</span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Contact</span>
              <span className="text-xs font-medium text-slate-700 tabular-nums flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400" /> {client.phone || 'N/A'}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Billing Address</span>
              <span className="text-xs font-medium text-slate-700">{client.address || 'N/A'}</span>
            </div>
          </div>

          <div className="p-4 sm:px-5 bg-brand-primary/[0.04] flex flex-col justify-center">
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">Outstanding Due</span>
              <span className="text-lg font-bold text-brand-primary tabular-nums">{formatCurrency(currentBalance)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500 tabular-nums">
              <span>Billed: <strong className="text-slate-700">{formatCurrency(totalBilled)}</strong></span>
              <span>Paid: <strong className="text-emerald-600">{formatCurrency(totalPaid)}</strong></span>
            </div>
          </div>
        </div>

        {/* Account Ledger Table */}
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2.5 px-3 w-12 text-center">Sr.</th>
                  <th className="py-2.5 px-3.5">Date</th>
                  <th className="py-2.5 px-3.5">Particulars</th>
                  <th className="py-2.5 px-3.5 text-right">Debit (₹)</th>
                  <th className="py-2.5 px-3.5 text-right">Credit (₹)</th>
                  <th className="py-2.5 px-3.5 text-right">Balance (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {ledgerEntries.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-500">No transactions recorded for this client.</td>
                  </tr>
                ) : ledgerEntries.map((entry, idx) => (
                  <tr key={entry._id} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 whitespace-nowrap">
                    <td className="py-2.5 px-3 text-center text-slate-500 font-medium tabular-nums">{idx + 1}</td>
                    <td className="py-2.5 px-3.5 text-slate-700 tabular-nums">
                      {new Date(entry.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <span className="font-semibold text-brand-primary">Invoice #{entry.invoiceNumber}</span>
                      <span className="text-xs text-slate-500 ml-2">({entry.bookings?.length || 0} Trips)</span>
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-semibold text-slate-800 tabular-nums">
                      {entry.debit > 0 ? formatCurrency(entry.debit) : '-'}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-semibold text-emerald-600 tabular-nums">
                      {entry.credit > 0 ? formatCurrency(entry.credit) : '-'}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-semibold text-brand-primary tabular-nums">
                      {formatCurrency(entry.runningBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 border-t border-slate-300 text-[13px] tabular-nums">
                <tr className="divide-x divide-slate-200/60">
                  <td colSpan={3} className="py-2.5 px-3.5 text-right font-semibold text-slate-600">Closing Balance:</td>
                  <td className="py-2.5 px-3.5 text-right font-bold text-slate-800">{formatCurrency(totalBilled)}</td>
                  <td className="py-2.5 px-3.5 text-right font-bold text-emerald-600">{formatCurrency(totalPaid)}</td>
                  <td className="py-2.5 px-3.5 text-right font-bold text-brand-primary text-sm">{formatCurrency(currentBalance)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
