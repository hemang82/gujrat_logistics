'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { ThemeSelect } from '@/components/ui/theme-select';
import { toast } from 'sonner';
import { Plus, Trash2, Edit2, Check, X, Search, Package, FileText } from 'lucide-react';
import ConfirmDialog from '@/components/admin/ConfirmDialog';

type MasterItem = {
  _id: string;
  name: string;
  defaultRate?: number;
  rateBasis?: 'N' | 'W';
  usageCount: number;
  isActive: boolean;
  createdAt: string;
};

type TabType = 'packaging' | 'description';

export default function MastersPage() {
  const [activeTab, setActiveTab] = useState<TabType>('packaging');
  const [items, setItems] = useState<MasterItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [newDefaultRate, setNewDefaultRate] = useState('');
  const [newRateBasis, setNewRateBasis] = useState<'N' | 'W'>('N');
  const [isAdding, setIsAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDefaultRate, setEditDefaultRate] = useState('');
  const [editRateBasis, setEditRateBasis] = useState<'N' | 'W'>('N');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/masters?type=${activeTab}&q=${encodeURIComponent(search)}`);
      const data = await res.json();
      setItems(data || []);
    } catch {
      toast.error('Could not load masters');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, search]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleAdd = async () => {
    if (!newName.trim()) return toast.error('Please enter a name');
    setIsAdding(true);
    try {
      const cleanName = activeTab === 'packaging' ? newName.trim().toUpperCase() : newName.trim();
      const payload: any = { type: activeTab, name: cleanName };
      if (activeTab === 'packaging') {
        payload.defaultRate = Math.max(0, Number(newDefaultRate) || 0);
        payload.rateBasis = newRateBasis;
      }
      const res = await fetch('/api/admin/masters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data.error || 'Failed to add');
      toast.success(`${activeTab === 'packaging' ? 'Packaging' : 'Description'} added!`);
      setNewName('');
      setNewDefaultRate('');
      setNewRateBasis('N');
      fetchItems();
    } catch {
      toast.error('An error occurred');
    } finally {
      setIsAdding(false);
    }
  };

  const handleEdit = async (id: string) => {
    if (!editName.trim()) return toast.error('Name cannot be empty');
    try {
      const cleanName = activeTab === 'packaging' ? editName.trim().toUpperCase() : editName.trim();
      const payload: any = { type: activeTab, name: cleanName };
      if (activeTab === 'packaging') {
        payload.defaultRate = Math.max(0, Number(editDefaultRate) || 0);
        payload.rateBasis = editRateBasis;
      }
      const res = await fetch(`/api/admin/masters/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return toast.error('Failed to update');
      toast.success('Updated successfully!');
      setEditId(null);
      fetchItems();
    } catch {
      toast.error('An error occurred');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/masters/${deleteId}?type=${activeTab}`, { method: 'DELETE' });
      if (!res.ok) return toast.error('Failed to delete');
      toast.success('Deleted successfully!');
      setDeleteId(null);
      fetchItems();
    } catch {
      toast.error('An error occurred');
    } finally {
      setIsDeleting(false);
    }
  };

  const tabs = [
    { key: 'packaging' as TabType, label: 'Packaging Types', icon: Package, desc: 'e.g. Bora, Box, Bundle, Bag' },
    { key: 'description' as TabType, label: 'Item Descriptions', icon: FileText, desc: 'e.g. Cotton, Rice, Chemicals' },
  ];

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        {/* Line 1: Unified Title & Tabs */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <Package className="w-4 h-4 text-brand-primary shrink-0" />
              <span>PKG &amp; Items</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">
              Manage packaging types and item descriptions for booking form
            </p>
          </div>
          <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 shrink-0">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => { setActiveTab(tab.key); setSearch(''); setNewName(''); setEditId(null); }}
                  className={`cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold text-xs transition-all ${
                    isActive
                      ? 'bg-white text-brand-primary shadow-none border border-slate-200/70'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Line 2: Slim Add + Search Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 flex-1 max-w-2xl">
            <Input
              value={newName}
              onChange={(e) => setNewName(activeTab === 'packaging' ? e.target.value.toUpperCase() : e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              placeholder={activeTab === 'packaging' ? 'New packaging type (e.g. Bora, Box)...' : 'New item description (e.g. Cotton, Rice)...'}
              className="h-8 bg-white border-slate-300/80 focus-visible:ring-brand-primary text-xs rounded-[6px] flex-1 min-w-[160px]"
            />
            {activeTab === 'packaging' && (
              <>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={newDefaultRate}
                  onChange={(e) => setNewDefaultRate(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                  placeholder="Default ₹ (0 = Manual)"
                  className="h-8 w-36 bg-white border-slate-300/80 focus-visible:ring-brand-primary text-xs rounded-[6px] tabular-nums"
                />
                <div className="w-32 shrink-0">
                  <ThemeSelect
                    name="newRateBasis"
                    value={newRateBasis}
                    onChange={(e) => setNewRateBasis(e.target.value === 'W' ? 'W' : 'N')}
                    options={[
                      { value: 'N', label: 'Per Pkg (N)' },
                      { value: 'W', label: 'Per Kg (W)' },
                    ]}
                    className="!h-8 text-xs font-semibold rounded-[6px]"
                  />
                </div>
              </>
            )}
            <Button
              onClick={handleAdd}
              disabled={isAdding || !newName.trim()}
              className="h-8 px-3 rounded-[6px] bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold shadow-none flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </Button>
          </div>
          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="pl-8 h-8 bg-white border-slate-300/80 focus-visible:ring-brand-primary text-xs rounded-[6px] w-full"
            />
          </div>
        </div>

        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2.5 px-3 w-14 text-center">Sr.</th>
                  <th className="py-2.5 px-3.5">Name</th>
                  {activeTab === 'packaging' && (
                    <th className="py-2.5 px-3.5 w-56">Default Rate (₹)</th>
                  )}
                  <th className="py-2.5 px-3.5 w-28 text-center">Used</th>
                  <th className="py-2.5 px-3.5 w-28 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                      <td className="py-2.5 px-3 text-center"><div className="h-3.5 w-5 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                      <td className="py-2.5 px-3.5"><div className="h-3.5 w-44 bg-slate-200/80 rounded animate-pulse" /></td>
                      {activeTab === 'packaging' && (
                        <td className="py-2.5 px-3.5"><div className="h-5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                      )}
                      <td className="py-2.5 px-3.5 text-center"><div className="h-5 w-10 bg-brand-primary/15 rounded-full mx-auto animate-pulse" /></td>
                      <td className="py-2 px-3.5 text-right"><div className="h-7 w-16 bg-slate-100 rounded-lg ml-auto animate-pulse" /></td>
                    </tr>
                  ))
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={activeTab === 'packaging' ? 5 : 4} className="py-16 text-center text-slate-500">
                      <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        {activeTab === 'packaging' ? <Package className="w-6 h-6 text-slate-400" /> : <FileText className="w-6 h-6 text-slate-400" />}
                      </div>
                      <p className="text-sm font-semibold text-slate-800">No {activeTab === 'packaging' ? 'packaging types' : 'item descriptions'} found</p>
                      <p className="text-xs text-slate-400 mt-1">Add one above to get started</p>
                    </td>
                  </tr>
                ) : (
                  items.map((item, idx) => (
                    <tr key={item._id} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60">
                      <td className="py-2.5 px-3 text-center text-slate-500 font-medium tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3.5">
                        {editId === item._id ? (
                          <Input
                            value={editName}
                            onChange={(e) => setEditName(activeTab === 'packaging' ? e.target.value.toUpperCase() : e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleEdit(item._id);
                              if (e.key === 'Escape') setEditId(null);
                            }}
                            className="h-7.5 text-xs font-semibold text-slate-900 rounded-[6px] border-brand-primary/50 focus-visible:ring-brand-primary"
                            autoFocus
                          />
                        ) : (
                          <span className="font-semibold text-slate-800">{item.name}</span>
                        )}
                      </td>
                      {activeTab === 'packaging' && (
                        <td className="py-2.5 px-3.5">
                          {editId === item._id ? (
                            <div className="flex items-center gap-1.5">
                              <Input
                                type="number"
                                min={0}
                                step="0.01"
                                value={editDefaultRate}
                                onChange={(e) => setEditDefaultRate(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleEdit(item._id);
                                  if (e.key === 'Escape') setEditId(null);
                                }}
                                placeholder="0"
                                className="h-7.5 w-24 text-xs font-semibold text-slate-900 rounded-[6px] border-brand-primary/50 tabular-nums"
                              />
                              <div className="w-28 shrink-0">
                                <ThemeSelect
                                  name="editRateBasis"
                                  value={editRateBasis}
                                  onChange={(e) => setEditRateBasis(e.target.value === 'W' ? 'W' : 'N')}
                                  options={[
                                    { value: 'N', label: '/ Pkg (N)' },
                                    { value: 'W', label: '/ Kg (W)' },
                                  ]}
                                  className="!h-7.5 text-[11px] font-semibold rounded-[6px]"
                                />
                              </div>
                            </div>
                          ) : Number(item.defaultRate) > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-xs font-semibold tabular-nums">
                              ₹{Number(item.defaultRate).toLocaleString('en-IN')} / {item.rateBasis === 'W' ? 'Kg (W)' : 'Pkg (N)'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[11px] font-medium">
                              Manual
                            </span>
                          )}
                        </td>
                      )}
                      <td className="py-2.5 px-3.5 text-center">
                        <span className="inline-flex items-center justify-center bg-brand-primary/10 text-brand-primary text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums">
                          {item.usageCount}×
                        </span>
                      </td>
                      <td className="py-2 px-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {editId === item._id ? (
                            <>
                              <button onClick={() => handleEdit(item._id)} className="p-1.5 text-emerald-600 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer" title="Save">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => setEditId(null)} className="p-1.5 text-slate-500 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer" title="Cancel">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => {
                                  setEditId(item._id);
                                  setEditName(item.name);
                                  setEditDefaultRate(String(Number(item.defaultRate) || ''));
                                  setEditRateBasis(item.rateBasis === 'W' ? 'W' : 'N');
                                }}
                                className="p-1.5 text-emerald-600 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer"
                                title="Edit"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => { setDeleteId(item._id); setDeleteName(item.name); }}
                                className="p-1.5 text-red-500 bg-red-50 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {items.length > 0 && (
            <div className="px-5 py-2.5 border-t border-slate-200 bg-slate-50/50">
              <p className="text-xs text-slate-500 font-medium tabular-nums">
                {items.length} {activeTab === 'packaging' ? 'packaging types' : 'item descriptions'} total
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Entry?"
        description={`Are you sure you want to delete "${deleteName}"? This cannot be undone.`}
        confirmText={isDeleting ? 'Deleting...' : 'Yes, delete it'}
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeleting}
        closeOnConfirm={false}
      />
    </div>
  );
}






