'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, User, Phone, MapPin, Mail, AlertCircle, Pencil, Trash2, Eye, X, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/currencyUtils';
import ConfirmDialog from '@/components/admin/ConfirmDialog';

export default function AgentList({ initialAgents }: { initialAgents: any[] }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [agents, setAgents] = useState(initialAgents);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const filteredAgents = agents.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    (a.phone && a.phone.includes(search)) ||
    (a.agentType && a.agentType.toLowerCase().includes(search.toLowerCase()))
  );

  const totalCount = filteredAgents.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const safePage = Math.min(page, totalPages);
  const paginatedAgents = filteredAgents.slice((safePage - 1) * limit, safePage * limit);

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      const res = await fetch(`/api/admin/agents/${deleteTarget.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        toast.success('Agent deleted successfully');
        setAgents(prev => prev.filter(a => a._id !== deleteTarget.id));
        setDeleteTarget(null);
        router.refresh();
      } else {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete agent');
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        {/* Line 1: Unified Title & Primary Action */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <User className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Agent Master</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">
              Manage transport agents, local brokers, and custom commission partners
            </p>
          </div>
          <Link href="/admin/agents/new" className="shrink-0">
            <Button className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center gap-1.5 transition-all">
              <Plus className="w-3.5 h-3.5" /> Add New Agent
            </Button>
          </Link>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
          <span className="text-xs font-medium text-slate-500 hidden sm:inline-block tabular-nums">
            Showing <span className="font-semibold text-slate-700">{paginatedAgents.length}</span> of <span className="font-semibold text-slate-700">{totalCount}</span> Agents
          </span>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <Input
              placeholder="Search agents by name, type, or phone..."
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
                  <th className="py-2.5 px-3.5">Agent Name</th>
                  <th className="py-2.5 px-3.5">Agent Type</th>
                  <th className="py-2.5 px-3.5">Contact Detail</th>
                  <th className="py-2.5 px-3.5">Address</th>
                  <th className="py-2.5 px-3.5">Branch</th>
                  <th className="py-2.5 px-3.5 text-right">Opening Balance</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {paginatedAgents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center">
                        <AlertCircle className="w-9 h-9 text-slate-300 mb-2" />
                        <p className="text-sm font-medium text-slate-700">No agents found. Click &quot;Add New Agent&quot; to create one.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedAgents.map((agent: any, idx: number) => (
                    <tr key={agent._id} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60">
                      <td className="py-2.5 px-3 text-center text-slate-500 font-medium tabular-nums">
                        {(safePage - 1) * limit + idx + 1}
                      </td>
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7.5 h-7.5 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary shrink-0">
                            <User className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex flex-col">
                            <span>{agent.name}</span>
                            {agent.gstNumber && <span className="text-[10px] text-slate-500 font-normal tracking-wide mt-0.5">GST: {agent.gstNumber}</span>}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          agent.agentType === 'Transporter'
                            ? 'bg-blue-50 text-blue-700'
                            : agent.agentType === 'Dalal'
                            ? 'bg-purple-50 text-purple-700'
                            : 'bg-orange-50 text-orange-700'
                        }`}>
                          {agent.agentType}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="flex flex-col gap-0.5 text-xs text-slate-700">
                          {agent.phone && (
                            <span className="flex items-center gap-1 tabular-nums">
                              <Phone className="w-3 h-3 text-slate-400" /> {agent.phone}
                            </span>
                          )}
                          {agent.email && (
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3 text-slate-400" /> {agent.email}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 max-w-xs truncate text-slate-700">
                        {agent.address || '-'}
                      </td>
                      <td className="py-2.5 px-3.5 font-medium text-slate-800">
                        {agent.branch?.name || <span className="text-slate-400 italic text-xs">Unassigned</span>}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(agent.openingBalance || 0, { decimals: 2 })}
                      </td>
                      <td className="py-2 px-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedAgent(agent)}
                            className="p-1.5 text-brand-primary bg-brand-primary/10 rounded-lg hover:bg-brand-primary/20 transition-colors cursor-pointer"
                            title="View"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/admin/agents/${agent._id}/edit`}
                            className="p-1.5 text-emerald-600 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => setDeleteTarget({ id: agent._id, name: agent.name })}
                            className="p-1.5 text-red-500 bg-red-50 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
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

      {/* Agent Details Modal */}
      {selectedAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-gray-100 p-5 bg-gray-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">{selectedAgent.name}</h2>
                  <p className="text-xs font-semibold text-gray-500">{selectedAgent.agentType}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedAgent(null)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Contact Number</span>
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Phone className="w-4 h-4 text-gray-400" />
                    {selectedAgent.phone || '-'}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Email Address</span>
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Mail className="w-4 h-4 text-gray-400" />
                    {selectedAgent.email || '-'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Opening Balance</span>
                  <div className="text-sm font-semibold text-gray-700">
                    ₹{(selectedAgent.openingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">GST Number</span>
                  <div className="text-sm font-semibold text-gray-700">
                    {selectedAgent.gstNumber || '-'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Branch</span>
                  <div className="text-sm font-semibold text-gray-700">
                    {selectedAgent.branch?.name || 'Unassigned'}
                  </div>
                </div>
              </div>

              <div className="space-y-1 pt-2 border-t border-gray-100">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Full Address</span>
                <div className="flex items-start gap-2 text-sm font-semibold text-gray-700 mt-1">
                  <MapPin className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                  <p className="leading-relaxed">{selectedAgent.address || 'No address provided'}</p>
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <Link href={`/admin/agents/${selectedAgent._id}/edit`}>
                <Button variant="outline" className="h-8 px-3.5 text-xs font-medium rounded-lg border-slate-300">Edit Agent</Button>
              </Link>
              <Button onClick={() => setSelectedAgent(null)} className="h-8 px-3.5 text-xs font-semibold bg-brand-primary hover:bg-brand-primary-dark text-white rounded-lg shadow-none">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Agent"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        variant="danger"
        confirmText="Delete"
      />
    </div>
  );
}
