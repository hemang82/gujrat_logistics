'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ThemeSelect } from '@/components/ui/theme-select';
import { Search, Plus, Building2, Phone, Eye, Pencil, Trash2, ChevronLeft, ChevronRight, X, IndianRupee, Tag } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/currencyUtils';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { PackagingRateRule, normalizeRateBasis } from '@/lib/rateMasterUtils';

export default function ClientList({ initialClients }: { initialClients: any[] }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    gstin: '',
    address: ''
  });

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Party Rate Card Modal State
  const [rateClient, setRateClient] = useState<any>(null);
  const [rateRows, setRateRows] = useState<PackagingRateRule[]>([]);
  const [masterPackaging, setMasterPackaging] = useState<{ name: string; defaultRate?: number; rateBasis?: 'N' | 'W' }[]>([]);
  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgRate, setNewPkgRate] = useState('');
  const [newPkgBasis, setNewPkgBasis] = useState<'N' | 'W'>('N');
  const [rateSearch, setRateSearch] = useState('');
  const [isSavingRates, setIsSavingRates] = useState(false);

  const openRateCardModal = async (client: any) => {
    setRateClient(client);
    setRateSearch('');
    setRateRows(
      Array.isArray(client.packagingRates)
        ? client.packagingRates.map((r: any) => ({
            packaging: r.packaging || '',
            rate: Number(r.rate) || 0,
            basis: normalizeRateBasis(r.basis),
          }))
        : []
    );
    setNewPkgName('');
    setNewPkgRate('');
    setNewPkgBasis('N');

    if (masterPackaging.length === 0) {
      try {
        const res = await fetch('/api/admin/masters?type=packaging');
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list)) {
            setMasterPackaging(list);
          }
        }
      } catch {
        // ignore master fetch errors
      }
    }
  };

  const handleAddRateRow = () => {
    const pkg = newPkgName.trim().toUpperCase();
    const rateVal = Number(newPkgRate);
    if (!pkg) return toast.error('Please select or enter Packaging type');
    if (isNaN(rateVal) || rateVal <= 0) return toast.error('Please enter a valid Rate greater than 0');

    setRateRows((prev) => {
      const idx = prev.findIndex((r) => r.packaging.toLowerCase() === pkg.toLowerCase());
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { packaging: pkg, rate: rateVal, basis: newPkgBasis };
        return next;
      }
      return [...prev, { packaging: pkg, rate: rateVal, basis: newPkgBasis }];
    });
    setNewPkgName('');
    setNewPkgRate('');
    setNewPkgBasis('N');
  };

  const handleSaveRates = async () => {
    if (!rateClient) return;
    setIsSavingRates(true);
    try {
      const res = await fetch(`/api/admin/clients/${rateClient._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packagingRates: rateRows }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to save rates');
      toast.success(`Saved ${rateRows.length} rate rule(s) for ${rateClient.name}`);
      setRateClient(null);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Error saving rate card');
    } finally {
      setIsSavingRates(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData({ name: '', phone: '', gstin: '', address: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (client: any) => {
    setEditingId(client._id);
    setFormData({
      name: client.name || '',
      phone: client.phone || '',
      gstin: client.gstin || '',
      address: client.address || ''
    });
    setIsModalOpen(true);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const url = editingId ? `/api/admin/clients/${editingId}` : '/api/admin/clients';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save client');

      toast.success(editingId ? 'Client updated successfully' : 'Client added successfully');
      setIsModalOpen(false);
      setEditingId(null);
      setFormData({ name: '', phone: '', gstin: '', address: '' });
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save client');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClient = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/admin/clients/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete client');
      toast.success('Client deleted successfully');
      setDeleteTarget(null);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete client');
    }
  };

  const filteredClients = initialClients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone && c.phone.includes(search)) ||
    (c.gstin && c.gstin.toLowerCase().includes(search.toLowerCase()))
  );

  const totalCount = filteredClients.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const safePage = Math.min(page, totalPages);
  const paginatedClients = filteredClients.slice((safePage - 1) * limit, safePage * limit);

  const totalOutstanding = initialClients.reduce((acc, curr) => acc + (curr.pendingBalance || 0), 0);

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        {/* Line 1: Unified Title & Primary Actions */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <Building2 className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Client Ledger</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">
              Manage parties and track outstanding balances
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="bg-red-50 text-red-700 px-3 py-1.5 rounded-lg border border-red-200/80 text-xs font-semibold tabular-nums">
              Total Due: {formatCurrency(totalOutstanding, { decimals: 0 })}
            </div>
            <Button
              onClick={openAddModal}
              className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> Add New Client
            </Button>
          </div>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
          <span className="text-xs font-medium text-slate-500 hidden sm:inline-block tabular-nums">
            Showing <span className="font-semibold text-slate-700">{paginatedClients.length}</span> of <span className="font-semibold text-slate-700">{totalCount}</span> Clients
          </span>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <Input
              placeholder="Search name, phone, or GSTIN..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-8 bg-white border-slate-300/80 focus-visible:ring-brand-primary h-8 text-xs rounded-[6px]"
            />
          </div>
        </div>

        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2.5 px-3 w-14 text-center">Sr.</th>
                  <th className="py-2.5 px-3.5">Client Name</th>
                  <th className="py-2.5 px-3.5">Contact</th>
                  <th className="py-2.5 px-3.5 text-center">Invoices</th>
                  <th className="py-2.5 px-3.5 text-right">Total Billed</th>
                  <th className="py-2.5 px-3.5 text-right">Outstanding (Due)</th>
                  <th className="py-2.5 px-3.5 text-center">Rate Card</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {paginatedClients.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-slate-500">
                      <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-slate-800">No clients found</p>
                    </td>
                  </tr>
                ) : paginatedClients.map((client, idx) => (
                  <tr key={client._id} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 whitespace-nowrap">
                    <td className="py-2.5 px-3 text-center text-slate-500 font-medium tabular-nums">
                      {(safePage - 1) * limit + idx + 1}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary font-semibold text-xs shrink-0">
                          {client.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <Link href={`/admin/clients/${client._id}`} className="font-semibold text-slate-900 hover:text-brand-primary hover:underline">
                            {client.name}
                          </Link>
                          {client.gstin && <div className="text-[11px] text-slate-500 tabular-nums">GST: {client.gstin}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-slate-700 font-medium tabular-nums">
                      {client.phone ? <div className="flex items-center gap-1"><Phone className="w-3 h-3 text-slate-400"/> {client.phone}</div> : <span className="text-slate-400">N/A</span>}
                    </td>
                    <td className="py-2.5 px-3.5 text-center">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums">{client.invoiceCount}</span>
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-medium text-slate-700 tabular-nums">
                      {formatCurrency(client.totalBilled || 0, { decimals: 0 })}
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums">
                      <span className={`font-semibold ${client.pendingBalance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                        {formatCurrency(client.pendingBalance || 0, { decimals: 0 })}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => openRateCardModal(client)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                          Array.isArray(client.packagingRates) && client.packagingRates.length > 0
                            ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                        title="Configure Client Packaging Rates"
                      >
                        <Tag className="w-3 h-3" />
                        {Array.isArray(client.packagingRates) && client.packagingRates.length > 0
                          ? `${client.packagingRates.length} Rate${client.packagingRates.length > 1 ? 's' : ''}`
                          : 'Set Rates'}
                      </button>
                    </td>
                    <td className="py-2 px-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/clients/${client._id}`}
                          className="p-1.5 text-brand-primary bg-brand-primary/10 rounded-lg hover:bg-brand-primary/20 transition-colors"
                          title="View Ledger"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => openEditModal(client)}
                          className="p-1.5 text-emerald-600 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer"
                          title="Edit Client"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ id: client._id, name: client.name })}
                          className="p-1.5 text-red-500 bg-red-50 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                          title="Delete Client"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 || totalCount > 10 ? (
            <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-slate-200 bg-white gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 font-medium tabular-nums">
                  Showing page {safePage} of {totalPages} ({totalCount} total)
                </span>
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
                  <span className="text-xs text-slate-500 font-medium">Rows:</span>
                  <select
                    value={limit}
                    onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                    className="h-8 rounded-md border border-slate-200 text-xs px-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-primary"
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
                  disabled={safePage === 1}
                  variant="outline"
                  className="h-9 px-3 rounded-[8px] border border-[#64748b59]"
                >
                  <ChevronLeft className="w-4 h-4 mr-0.5" /> Previous
                </Button>
                <Button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  variant="outline"
                  className="h-9 px-3 rounded-[8px] border border-[#64748b59]"
                >
                  Next <ChevronRight className="w-4 h-4 ml-0.5" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Add / Edit Client Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-800">
                  {editingId ? 'Edit Client' : 'Add New Client'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {editingId ? 'Update client party details.' : 'Create a new ledger account for a party.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={handleSaveClient}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') {
                  e.preventDefault();
                }
              }}
              className="p-5 space-y-3.5"
            >
              <div>
                <Label htmlFor="client-name" className="text-xs font-medium text-slate-600">Client Name (Party Name) *</Label>
                <Input
                  id="client-name"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="e.g. Reliance Industries"
                  className="mt-1 h-9 bg-white rounded-[6px] border-slate-300/80 focus-visible:ring-1 focus-visible:border-brand-primary focus-visible:ring-brand-primary text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="client-phone" className="text-xs font-medium text-slate-600">Phone Number</Label>
                  <Input
                    id="client-phone"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Optional"
                    className="mt-1 h-9 bg-white rounded-[6px] border-slate-300/80 focus-visible:ring-1 focus-visible:border-brand-primary focus-visible:ring-brand-primary text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="client-gstin" className="text-xs font-medium text-slate-600">GSTIN</Label>
                  <Input
                    id="client-gstin"
                    value={formData.gstin}
                    onChange={e => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                    placeholder="Optional"
                    className="mt-1 h-9 bg-white rounded-[6px] border-slate-300/80 focus-visible:ring-1 focus-visible:border-brand-primary focus-visible:ring-brand-primary text-sm uppercase"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="client-address" className="text-xs font-medium text-slate-600">Billing Address</Label>
                <Input
                  id="client-address"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Complete address"
                  className="mt-1 h-9 bg-white rounded-[6px] border-slate-300/80 focus-visible:ring-1 focus-visible:border-brand-primary focus-visible:ring-brand-primary text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="h-9 px-4 rounded-lg border-slate-300 text-xs font-medium">
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="h-9 px-4 rounded-lg bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold shadow-none">
                  {isSubmitting ? 'Saving...' : (editingId ? 'Update Client' : 'Save Client')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteClient}
        title="Delete Client"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        variant="danger"
        confirmText="Delete"
      />

      {/* Party Rate Card Modal */}
      {rateClient && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-white">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-brand-primary shrink-0" />
                  <span className="truncate">Rate Card — {rateClient.name}</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Overrides Default Packaging Rates when booking for this Consignor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRateClient(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Quick-pick Packaging Master Chips (Top 8 most used) */}
              {masterPackaging.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Quick Pick (Top Used):</p>
                  <div className="flex flex-wrap gap-1.5">
                    {masterPackaging.slice(0, 8).map((m) => (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => {
                          setNewPkgName(m.name);
                          if (Number(m.defaultRate) > 0 && !newPkgRate) {
                            setNewPkgRate(String(m.defaultRate));
                          }
                          setNewPkgBasis(m.rateBasis === 'W' ? 'W' : 'N');
                        }}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                          newPkgName.toLowerCase() === m.name.toLowerCase()
                            ? 'bg-brand-primary text-white border-brand-primary'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-brand-primary/50'
                        }`}
                      >
                        {m.name}
                        {Number(m.defaultRate) > 0 ? ` (₹${m.defaultRate})` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Add Rate Rule Row */}
              <div className="grid grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-lg border border-slate-200/80">
                <div className="col-span-5">
                  <Label className="text-[11px] font-semibold text-slate-600">Packaging *</Label>
                  <div className="mt-1">
                    <ThemeSelect
                      name="newPkgName"
                      value={newPkgName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNewPkgName(val);
                        const match = masterPackaging.find((m) => m.name.toLowerCase() === val.toLowerCase());
                        if (match) {
                          if (Number(match.defaultRate) > 0 && !newPkgRate) {
                            setNewPkgRate(String(match.defaultRate));
                          }
                          setNewPkgBasis(match.rateBasis === 'W' ? 'W' : 'N');
                        }
                      }}
                      placeholder="Search packaging..."
                      options={masterPackaging.map((m) => ({
                        value: m.name,
                        label: Number(m.defaultRate) > 0 ? `${m.name} (₹${m.defaultRate})` : m.name,
                      }))}
                      className="!h-8 text-xs font-semibold rounded-[6px]"
                    />
                  </div>
                </div>
                <div className="col-span-2">
                  <Label className="text-[11px] font-semibold text-slate-600">Rate (₹) *</Label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={newPkgRate}
                    onChange={(e) => setNewPkgRate(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddRateRow())}
                    placeholder="80"
                    className="mt-1 h-8 bg-white text-xs rounded-[6px] border-slate-300 tabular-nums"
                  />
                </div>
                <div className="col-span-3">
                  <Label className="text-[11px] font-semibold text-slate-600">Basis</Label>
                  <div className="mt-1">
                    <ThemeSelect
                      name="newPkgBasis"
                      value={newPkgBasis}
                      onChange={(e) => setNewPkgBasis(e.target.value === 'W' ? 'W' : 'N')}
                      options={[
                        { value: 'N', label: 'Per Pkg (N)' },
                        { value: 'W', label: 'Per Kg (W)' },
                      ]}
                      className="!h-8 text-xs font-semibold rounded-[6px]"
                    />
                  </div>
                </div>
                <div className="col-span-2">
                  <Button
                    type="button"
                    onClick={handleAddRateRow}
                    className="w-full h-8 px-2 rounded-[6px] bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold cursor-pointer"
                  >
                    + Add
                  </Button>
                </div>
              </div>

              {/* Configured Rates List */}
              {rateRows.length > 4 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600">
                    Added Rates ({rateRows.length})
                  </span>
                  <div className="relative w-48">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <Input
                      value={rateSearch}
                      onChange={(e) => setRateSearch(e.target.value)}
                      placeholder="Filter added rates..."
                      className="pl-7.5 h-7.5 text-xs rounded-[6px] border-slate-300"
                    />
                  </div>
                </div>
              )}
              <div className="border border-slate-200 rounded-lg overflow-hidden max-h-60 overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 sticky top-0 z-10">
                    <tr>
                      <th className="py-2 px-3">Packaging</th>
                      <th className="py-2 px-3">Custom Rate (₹)</th>
                      <th className="py-2 px-3">Basis</th>
                      <th className="py-2 px-2 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rateRows.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-400 text-xs">
                          No custom rates yet — Default Packaging Rates will apply.
                        </td>
                      </tr>
                    ) : (
                      rateRows
                        .map((row, idx) => ({ row, idx }))
                        .filter(({ row }) => !rateSearch.trim() || row.packaging.toLowerCase().includes(rateSearch.trim().toLowerCase()))
                        .map(({ row, idx }) => (
                        <tr key={`${row.packaging}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-1.5 px-3 font-semibold text-slate-800">{row.packaging}</td>
                          <td className="py-1.5 px-3">
                            <Input
                              type="number"
                              min={0}
                              step="0.01"
                              value={row.rate}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                setRateRows((prev) => prev.map((r, i) => (i === idx ? { ...r, rate: val } : r)));
                              }}
                              className="h-7 w-24 text-xs font-semibold tabular-nums rounded border-slate-300"
                            />
                          </td>
                          <td className="py-1.5 px-3">
                            <div className="w-32">
                              <ThemeSelect
                                name={`rowBasis_${idx}`}
                                value={row.basis}
                                onChange={(e) => {
                                  const b = e.target.value === 'W' ? 'W' : 'N';
                                  setRateRows((prev) => prev.map((r, i) => (i === idx ? { ...r, basis: b } : r)));
                                }}
                                options={[
                                  { value: 'N', label: 'Per Pkg (N)' },
                                  { value: 'W', label: 'Per Kg (W)' },
                                ]}
                                className="!h-7 text-xs font-semibold rounded"
                              />
                            </div>
                          </td>
                          <td className="py-1.5 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => setRateRows((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 cursor-pointer"
                              title="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <Button type="button" variant="outline" onClick={() => setRateClient(null)} className="h-9 px-4 rounded-lg border-slate-300 text-xs font-medium cursor-pointer">
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={isSavingRates}
                  onClick={handleSaveRates}
                  className="h-9 px-4 rounded-lg bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold cursor-pointer"
                >
                  {isSavingRates ? 'Saving...' : 'Save Rate Card'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
