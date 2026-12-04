'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Search, Plus, Building2, Phone, Eye, Pencil, Trash2, ChevronLeft, ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/currencyUtils';
import ConfirmDialog from '@/components/admin/ConfirmDialog';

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
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {paginatedClients.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-slate-500">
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
    </div>
  );
}
