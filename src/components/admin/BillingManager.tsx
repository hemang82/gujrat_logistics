'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FileText, Printer, CheckSquare, Square, IndianRupee, CreditCard, Filter, Search } from 'lucide-react';
import { ThemeSelect } from '@/components/ui/theme-select';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/currencyUtils';

export default function BillingManager({ 
  initialPendingBookings, 
  initialInvoices,
  clients 
}: { 
  initialPendingBookings: any[];
  initialInvoices: any[];
  clients: any[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'pending' | 'invoices'>('pending');
  const [selectedBookings, setSelectedBookings] = useState<string[]>([]);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  
  // Invoice Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientGst, setClientGst] = useState('');

  // Handle client selection
  const handleClientSelect = (id: string) => {
    setClientId(id);
    setSelectedBookings([]); // Clear checked bookings when client changes
    if (id === 'new') {
      setClientName('');
      setClientAddress('');
      setClientPhone('');
      setClientGst('');
    } else {
      const client = clients.find(c => c._id === id);
      if (client) {
        setClientName(client.name);
        setClientAddress(client.address || '');
        setClientPhone(client.phone || '');
        setClientGst(client.gstin || '');
      }
    }
  };

  // Payment Update State
  const [updatingInvoice, setUpdatingInvoice] = useState<any>(null);
  const [amountToUpdate, setAmountToUpdate] = useState<number | ''>('');
  const [isUpdating, setIsUpdating] = useState(false);

  const toggleSelection = (id: string) => {
    setSelectedBookings(prev => 
      prev.includes(id) ? prev.filter(bId => bId !== id) : [...prev, id]
    );
  };

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedBookings.length === 0) return toast.error('Select at least one booking');
    
    setIsGenerating(true);
    try {
      const payload: any = {
        bookingIds: selectedBookings,
        clientName,
        clientAddress,
        clientPhone,
        clientGst
      };
      if (clientId && clientId !== 'new') {
        payload.clientId = clientId;
      }

      const res = await fetch('/api/admin/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success('Master invoice generated successfully');
      setSelectedBookings([]);
      setClientId('');
      setClientName('');
      setClientAddress('');
      setClientPhone('');
      setClientGst('');
      setActiveTab('invoices');
      router.refresh();
      
    } catch (err: any) {
      toast.error(err.message || 'Failed to generate invoice');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updatingInvoice || amountToUpdate === '') return;

    setIsUpdating(true);
    try {
      const res = await fetch(`/api/admin/invoices/${updatingInvoice._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountPaid: Number(amountToUpdate) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success('Payment updated successfully');
      setUpdatingInvoice(null);
      setAmountToUpdate('');
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update payment');
    } finally {
      setIsUpdating(false);
    }
  };

  const filteredPendingBookings = initialPendingBookings.filter(b => {
    if (!clientId || clientId === 'new') return true;
    const client = clients.find(c => c._id === clientId);
    if (!client) return true;
    return b.consignor?.name?.toLowerCase() === client.name.toLowerCase();
  });

  const selectedTotal = filteredPendingBookings
    .filter(b => selectedBookings.includes(b._id))
    .reduce((acc, curr) => acc + (curr.charges?.totalAmount || 0), 0);

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
        <button 
          onClick={() => setActiveTab('pending')}
          className={`cursor-pointer px-3.5 py-1.5 rounded-md font-semibold text-xs transition-all ${activeTab === 'pending' ? 'bg-white text-brand-primary border border-slate-200/70' : 'text-slate-600 hover:text-slate-800'}`}
        >
          Pending Bookings ({initialPendingBookings.length})
        </button>
        <button 
          onClick={() => setActiveTab('invoices')}
          className={`cursor-pointer px-3.5 py-1.5 rounded-md font-semibold text-xs transition-all ${activeTab === 'invoices' ? 'bg-white text-brand-primary border border-slate-200/70' : 'text-slate-600 hover:text-slate-800'}`}
        >
          Generated Invoices ({initialInvoices.length})
        </button>
      </div>

      {activeTab === 'pending' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2">
            <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
              <CardHeader className="flex flex-row items-center justify-between border-b border-slate-200 px-5 py-2.5 bg-slate-50/70">
                <CardTitle className="text-sm font-semibold text-slate-800">Unbilled LRs</CardTitle>
                {selectedBookings.length > 0 && (
                  <div className="bg-brand-primary/10 text-brand-primary px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums">
                    {selectedBookings.length} Selected ({formatCurrency(selectedTotal)})
                  </div>
                )}
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                        <th className="py-2.5 px-3.5 w-10 text-center">
                          <button onClick={() => {
                            if (selectedBookings.length === filteredPendingBookings.length) setSelectedBookings([]);
                            else setSelectedBookings(filteredPendingBookings.map(b => b._id));
                          }}>
                            {selectedBookings.length === filteredPendingBookings.length && filteredPendingBookings.length > 0 ? 
                              <CheckSquare className="w-4 h-4 text-brand-primary" /> : 
                              <Square className="w-4 h-4" />
                            }
                          </button>
                        </th>
                        <th className="py-2.5 px-3.5">LR Number</th>
                        <th className="py-2.5 px-3.5">Date</th>
                        <th className="py-2.5 px-3.5">Client (Consignor)</th>
                        <th className="py-2.5 px-3.5">Route</th>
                        <th className="py-2.5 px-3.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 text-[13px]">
                      {filteredPendingBookings.length === 0 ? (
                         <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-500">No pending bookings to invoice.</td>
                        </tr>
                      ) : filteredPendingBookings.map((b) => (
                        <tr key={b._id} className={`odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 cursor-pointer ${selectedBookings.includes(b._id) ? '!bg-brand-primary/5' : ''}`} onClick={() => toggleSelection(b._id)}>
                          <td className="py-2.5 px-3.5 text-center">
                            {selectedBookings.includes(b._id) ? 
                              <CheckSquare className="w-4 h-4 text-brand-primary mx-auto" /> : 
                              <Square className="w-4 h-4 text-slate-300 mx-auto" />
                            }
                          </td>
                          <td className="py-2.5 px-3.5 font-semibold text-brand-primary">{b.lrNumber}</td>
                          <td className="py-2.5 px-3.5 text-slate-700 font-medium tabular-nums">{new Date(b.bookingDate).toLocaleDateString('en-IN')}</td>
                          <td className="py-2.5 px-3.5 font-medium text-slate-900">{b.consignor?.name || 'N/A'}</td>
                          <td className="py-2.5 px-3.5 text-slate-700 font-medium capitalize">{b.pickupLocation} &rarr; {b.deliveryLocation}</td>
                          <td className="py-2.5 px-3.5 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(b.charges?.totalAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white sticky top-24 overflow-hidden py-0 gap-0">
              <CardHeader className="border-b border-slate-200 px-5 py-2.5 bg-slate-50/70">
                <CardTitle className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-primary" /> Generate Master Invoice
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                {selectedBookings.length === 0 ? (
                  <div className="text-center p-6 text-slate-500 border border-dashed border-slate-300 rounded-lg bg-slate-50/50">
                    <p className="text-xs">Select one or more bookings from the list to generate an invoice.</p>
                  </div>
                ) : (
                  <form
                    onSubmit={handleGenerateInvoice}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') {
                        e.preventDefault();
                      }
                    }}
                    className="space-y-3.5"
                  >
                    <div>
                      <Label htmlFor="clientSelect" className="text-xs font-medium text-slate-600">Select Client</Label>
                      <ThemeSelect 
                        name="selectedClient"
                        value={clientId} 
                        onChange={(e: any) => handleClientSelect(e.target.value)}
                        options={[
                          ...clients.map(c => ({ value: c._id, label: c.name })),
                          { value: 'new', label: '+ Add New Client (Manual Entry)' }
                        ]}
                        placeholder="-- Choose a Client --"
                        className="mt-1 h-9 rounded-[6px] border-slate-300/80 shadow-none text-sm"
                      />
                    </div>

                    {(clientId === 'new' || clients.length === 0) && (
                      <div>
                        <Label htmlFor="clientName" className="text-xs font-medium text-slate-600">Billed To (Client Name) *</Label>
                        <Input id="clientName" value={clientName} onChange={e => setClientName(e.target.value)} required placeholder="e.g. Reliance Industries" className="mt-1 h-9 rounded-[6px] border-slate-300/80 shadow-none text-sm" />
                      </div>
                    )}
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="clientPhone" className="text-xs font-medium text-slate-600">Phone</Label>
                        <Input id="clientPhone" value={clientPhone} onChange={e => setClientPhone(e.target.value)} disabled={clientId !== 'new' && !!clientId} placeholder="Optional" className="mt-1 h-9 rounded-[6px] border-slate-300/80 shadow-none text-sm" />
                      </div>
                      <div>
                        <Label htmlFor="clientGst" className="text-xs font-medium text-slate-600">GSTIN</Label>
                        <Input id="clientGst" value={clientGst} onChange={e => setClientGst(e.target.value)} disabled={clientId !== 'new' && !!clientId} placeholder="Optional" className="mt-1 h-9 rounded-[6px] border-slate-300/80 shadow-none text-sm" />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="clientAddress" className="text-xs font-medium text-slate-600">Billing Address</Label>
                      <Input id="clientAddress" value={clientAddress} onChange={e => setClientAddress(e.target.value)} disabled={clientId !== 'new' && !!clientId} placeholder="Complete address" className="mt-1 h-9 rounded-[6px] border-slate-300/80 shadow-none text-sm" />
                    </div>
                    <div className="pt-3 border-t border-slate-200">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-medium text-slate-500">Selected LRs:</span>
                        <span className="text-xs font-semibold text-slate-800 tabular-nums">{selectedBookings.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-semibold text-slate-800">Total Amount:</span>
                        <span className="text-base font-bold text-brand-primary tabular-nums">{formatCurrency(selectedTotal)}</span>
                      </div>
                    </div>
                    <Button type="submit" disabled={isGenerating} className="w-full font-semibold h-9 rounded-lg text-xs shadow-none bg-brand-primary hover:bg-brand-primary-dark text-white">
                      {isGenerating ? 'Generating...' : 'Create Master Invoice'}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'invoices' && (
        <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
          <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 px-5 py-2.5 bg-slate-50/70 gap-3">
            <CardTitle className="text-sm font-semibold text-slate-800">Generated Invoices</CardTitle>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
              <Input
                value={invoiceSearch}
                onChange={(e) => setInvoiceSearch(e.target.value)}
                placeholder="Search Invoice No or Client..."
                className="pl-8 h-8 bg-white rounded-[6px] border-slate-300/80 shadow-none focus-visible:ring-1 focus-visible:ring-brand-primary text-xs w-full"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                    <th className="py-2.5 px-3 w-14 text-center">Sr.</th>
                    <th className="py-2.5 px-3.5">Invoice No</th>
                    <th className="py-2.5 px-3.5">Date</th>
                    <th className="py-2.5 px-3.5">Client Name</th>
                    <th className="py-2.5 px-3.5 text-right">Amount</th>
                    <th className="py-2.5 px-3.5 text-center">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 text-[13px]">
                  {(() => {
                    const filtered = initialInvoices.filter(inv => {
                      if (!invoiceSearch) return true;
                      const term = invoiceSearch.toLowerCase();
                      return (
                        inv.invoiceNumber.toLowerCase().includes(term) ||
                        inv.clientName.toLowerCase().includes(term)
                      );
                    });
                    if (filtered.length === 0) {
                      return <tr><td colSpan={7} className="p-10 text-center text-slate-500">No matching invoices found.</td></tr>;
                    }
                    return filtered.map((inv, idx) => (
                      <tr key={inv._id} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 whitespace-nowrap">
                        <td className="py-2.5 px-3 text-center text-slate-500 font-medium tabular-nums">{idx + 1}</td>
                        <td className="py-2.5 px-3.5 font-semibold text-brand-primary tabular-nums">{inv.invoiceNumber}</td>
                        <td className="py-2.5 px-3.5 text-xs text-slate-600 tabular-nums">{new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</td>
                        <td className="py-2.5 px-3.5 font-medium text-slate-900">
                          {inv.clientName}
                          <span className="block text-[11px] text-slate-500">{inv.bookings.length} Trips</span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right tabular-nums">
                          <div className="font-semibold text-slate-900">{formatCurrency(inv.grandTotal)}</div>
                          {inv.amountPaid > 0 && <div className="text-[11px] text-emerald-600 font-medium">Paid: {formatCurrency(inv.amountPaid)}</div>}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase border inline-block
                            ${inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : ''}
                            ${inv.status === 'partial' ? 'bg-orange-50 text-orange-700 border-orange-200' : ''}
                            ${inv.status === 'unpaid' ? 'bg-red-50 text-red-700 border-red-200' : ''}
                          `}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-2 px-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => { setUpdatingInvoice(inv); setAmountToUpdate(inv.amountPaid); }}
                              className="h-7.5 px-2.5 text-xs rounded-lg border-slate-300 hover:border-brand-primary hover:text-brand-primary shadow-none"
                            >
                              <IndianRupee className="w-3.5 h-3.5 mr-1" /> Update Pay
                            </Button>
                            <Link href={`/admin/billing/${inv._id}/print`} target="_blank">
                              <Button variant="default" size="sm" className="h-7.5 px-2.5 text-xs rounded-lg bg-slate-800 hover:bg-black text-white shadow-none">
                                <Printer className="w-3.5 h-3.5 mr-1" /> Print
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Update Modal */}
      {updatingInvoice && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
              <h3 className="text-sm sm:text-base font-semibold text-slate-800">Update Payment</h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">Invoice: {updatingInvoice.invoiceNumber}</p>
            </div>
            <form onSubmit={handleUpdatePayment} className="p-5 space-y-4">
              <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-lg flex justify-between items-center">
                <span className="text-xs font-medium text-slate-600">Total Invoice Amount:</span>
                <span className="font-bold text-base text-slate-900 tabular-nums">{formatCurrency(updatingInvoice.grandTotal)}</span>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium text-slate-600">Total Amount Received So Far (₹)</Label>
                <Input 
                  type="number" 
                  value={amountToUpdate} 
                  onChange={(e) => setAmountToUpdate(e.target.value ? Number(e.target.value) : '')} 
                  required 
                  min="0"
                  max={updatingInvoice.grandTotal}
                  className="h-9 bg-white rounded-[6px] border-slate-300/80 focus-visible:ring-1 focus-visible:border-brand-primary focus-visible:ring-brand-primary text-sm font-semibold shadow-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" onClick={() => setUpdatingInvoice(null)} className="h-9 px-4 rounded-lg border-slate-300 text-xs font-medium shadow-none">Cancel</Button>
                <Button type="submit" disabled={isUpdating} className="h-9 px-5 rounded-lg bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold shadow-none">
                  {isUpdating ? 'Saving...' : 'Save Payment'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
