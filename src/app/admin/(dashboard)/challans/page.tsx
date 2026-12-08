'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { 
  Plus, Search,
  ChevronLeft, ChevronRight, FileText, CheckCircle2, AlertCircle, XCircle, Loader2, Zap, ExternalLink,
  Truck, X, Pencil
} from 'lucide-react';
import ListActions from '@/components/admin/ListActions';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import ManualCewbModal from '@/components/admin/ManualCewbModal';
import { fetchLive, getCachedData, invalidateLiveCache } from '@/lib/liveCache';
import ExportChallans from '@/components/admin/ExportChallans';
import { BranchAutocomplete } from '@/components/ui/branch-autocomplete';
import { Badge } from '@/components/ui/badge';
import { ThemeSelect } from '@/components/ui/theme-select';
import { DatePicker } from '@/components/ui/date-picker';
import { useUserStore } from '@/store/useUserStore';
import { formatDate } from '@/lib/dateUtils';
import { StatusBadge } from '@/components/admin/StatusBadge';

export default function ChallansListPage() {
  const router = useRouter();
  const user = useUserStore((state) => state.user);
  const isLogisticAdmin = user?.role === 'superadmin' || user?.role === 'logistic';
  const canView = isLogisticAdmin || user?.permissions?.challans?.canView !== false;
  const canCreate = user?.role !== 'superadmin' && user?.role !== 'logistic' && user?.permissions?.challans?.canAdd !== false;
  const canEdit = user?.role === 'superadmin' || user?.role === 'logistic' || user?.permissions?.challans?.canEdit !== false;
  const canDelete = user?.role === 'superadmin' || user?.role === 'logistic' || user?.permissions?.challans?.canDelete !== false;
  const hasEwbAccess = Boolean(user?.role === 'superadmin' || user?.ewbApiAccess);

  useEffect(() => {
    if (user && !canView) {
      toast.error('You do not have permission to view Challans');
      router.push('/admin/dashboard');
    }
  }, [user, canView, router]);
  
  const [challans, setChallans] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('');
  const [branch, setBranch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [branches, setBranches] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [generatingCewbId, setGeneratingCewbId] = useState<string | null>(null);
  const [cewbModalChallan, setCewbModalChallan] = useState<any | null>(null);
  const [manualCewbChallan, setManualCewbChallan] = useState<any | null>(null);

  const handleConfirmGenerateCewb = async () => {
    if (!cewbModalChallan) return;
    const challanId = cewbModalChallan._id;
    try {
      setGeneratingCewbId(challanId);
      const res = await fetch(`/api/admin/challans/${challanId}/cewb`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate CEWB');
      }
      toast.success(data.message || 'CEWB generated successfully!');
      setCewbModalChallan(null);
      fetchChallans();
    } catch (err: any) {
      toast.error(err.message || 'Error generating CEWB');
    } finally {
      setGeneratingCewbId(null);
    }
  };

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Fetch branches for logistic admin filter
  useEffect(() => {
    if (user && (user.role === 'logistic' || user.role === 'superadmin')) {
      fetch('/api/admin/branches?limit=1000')
        .then(res => res.json())
        .then(data => setBranches(data.branches || []))
        .catch(err => console.error('Failed to fetch branches', err));
    }
  }, [user]);

  const fetchChallans = async () => {
    const url = `/api/admin/challans?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&branch=${encodeURIComponent(branch)}&date=${encodeURIComponent(dateFilter)}&page=${page}&limit=${limit}&bookingCrossing=Booking`;
    const cached = getCachedData<any>(url);
    if (cached) {
      setChallans(cached.challans || []);
      setTotalPages(cached.totalPages || 1);
      setTotalCount(cached.totalCount || 0);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
    try {
      const data = await fetchLive<any>(url);
      setChallans(data.challans || []);
      setTotalPages(data.totalPages || 1);
      setTotalCount(data.totalCount || 0);
    } catch (error) {
      console.error('Could not load challans', error);
      if (!cached) setChallans([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChallans();
  }, [search, status, branch, dateFilter, page, limit]);

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; challanNumber: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = (id: string, challanNumber: string) => {
    setDeleteTarget({ id, challanNumber });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/challans/${deleteTarget.id}`, { method: 'DELETE' });
      if (res.ok) {
        invalidateLiveCache('/api/admin/challans');
        toast.success(`Challan ${deleteTarget.challanNumber} deleted successfully.`);
        setDeleteTarget(null);
        fetchChallans();
      } else {
        const err = await res.json();
        toast.error(`Error: ${err.error}`);
      }
    } catch (error) {
      toast.error('Could not delete challan.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-visible py-0 gap-0">
        {/* Line 1: Unified Title & Primary Actions */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight truncate">Lorry Challan / Lorry Hires</h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">Manage truck loading dispatch sheets and lorry hiring agreements</p>
          </div>
          <div className="flex items-center gap-2 shrink-0 print:hidden">
            <ExportChallans search={search} status={status} branch={branch} date={dateFilter} />
            {canCreate && (
              <Link href="/admin/challans/new">
                <Button className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center justify-center gap-1.5 transition-all">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Challan</span>
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2">
            <span className="text-xs font-medium text-slate-500 hidden lg:inline-block">
              Showing <span className="font-semibold text-slate-700">{challans.length}</span> of <span className="font-semibold text-slate-700">{totalCount}</span> Challans
            </span>
            
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <div className="relative w-full sm:w-[220px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
                <Input 
                  value={searchInput} 
                  onChange={(e) => setSearchInput(e.target.value)} 
                  placeholder="Search Challan No, Truck..." 
                  className="pl-8 pr-3 h-8 bg-white rounded-[6px] border border-[#64748b59] focus-visible:ring-2 focus-visible:ring-brand-primary/20 text-xs w-full"
                />
              </div>
              
              {isLogisticAdmin && (
                <div className="w-full sm:w-36 relative z-[60]">
                  <BranchAutocomplete
                    name="branch"
                    value={branch}
                    onChange={(e) => { setBranch(e.target.value); setPage(1); }}
                    options={[
                      { label: 'All Branches', value: '' },
                      ...branches.map(b => ({ label: b.name, value: b._id }))
                    ]}
                    placeholder="All Branches"
                    className="!rounded-[6px] !h-8 text-xs"
                  />
                </div>
              )}

              <div className="w-full sm:w-40 relative z-10">
                <DatePicker 
                  value={dateFilter} 
                  onChange={(val) => { setDateFilter(val); setPage(1); }} 
                  placeholder="Filter Date"
                  className="!rounded-[6px] !h-8 bg-white !border-[#64748b59] text-xs px-2.5"
                />
              </div>

              <div className="w-full sm:w-32 relative z-20">
                <ThemeSelect
                  name="status"
                  value={status}
                  onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                  options={[
                    { label: 'All Statuses', value: '' },
                    { label: 'Pending', value: 'pending' },
                    { label: 'In Transit', value: 'in_transit' },
                    { label: 'Delivered', value: 'delivered' }
                  ]}
                  placeholder="All Statuses"
                  className="!rounded-[6px] !h-8 bg-white !border-[#64748b59] text-xs px-2.5"
                />
              </div>
            </div>
          </div>
        </div>

        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2 px-1.5 xl:px-2.5 w-10 whitespace-nowrap text-center">Sr.</th>
                  <th className="py-2 px-2 xl:px-3">Challan No</th>
                  <th className="py-2 px-2 xl:px-3">Date</th>
                  <th className="py-2 px-2 xl:px-3">Route</th>
                  <th className="py-2 px-2 xl:px-3">Truck / Driver</th>
                  <th className="py-2 px-2 xl:px-3">Status</th>
                  <th className="py-2 px-2 xl:px-3">CEWB (Part-B)</th>
                  <th className="py-2 px-2 xl:px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-500 font-medium">Loading challans...</td>
                  </tr>
                ) : challans.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-500 font-medium">No challans found.</td>
                  </tr>
                ) : (
                  challans.map((ch, index) => (
                    <tr key={ch._id} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 whitespace-nowrap">
                      <td className="py-1.5 px-1.5 xl:px-2.5 text-xs text-slate-600 font-medium text-center tabular-nums">
                        {(page - 1) * limit + index + 1}
                      </td>
                      <td className="py-1.5 px-2 xl:px-3 font-semibold text-brand-primary uppercase">
                        <Link href={`/admin/challans/${ch._id}`} className="hover:underline">
                          {ch.branch?.code || 'GL'}-{ch.challanNumber}
                        </Link>
                      </td>
                      <td className="py-1.5 px-2 xl:px-3 text-slate-700 font-medium tabular-nums">
                        {formatDate(ch.challanDate)}
                      </td>
                      <td className="py-1.5 px-2 xl:px-3 text-slate-700 font-medium capitalize max-w-[120px] xl:max-w-[160px] truncate">
                        <span className="text-slate-700">{ch.branch?.name || ch.branch || 'N/A'}</span>
                        <span className="mx-1 text-slate-400">➔</span>
                        <span>{ch.memoDestinationBranch?.name || ch.memoDestinationBranch || 'N/A'}</span>
                      </td>
                      <td className="py-1.5 px-2 xl:px-3 text-[13px] max-w-[170px] xl:max-w-[230px] truncate" title={`${ch.truckNo?.vehicleNumber || ch.truckNo || 'N/A'} | Driver: ${ch.driverName?.name || ch.driverName || 'N/A'}`}>
                        <span className="font-semibold text-slate-900">{ch.truckNo?.vehicleNumber || ch.truckNo || 'N/A'}</span>
                        <span className="mx-1 text-slate-300">|</span>
                        <span className="text-slate-600 font-normal">Driver: {ch.driverName?.name || ch.driverName || 'N/A'}</span>
                      </td>
                      <td className="py-1.5 px-2 xl:px-3">
                        <StatusBadge status={ch.status} />
                      </td>
                      <td className="py-1.5 px-2 xl:px-3">
                        {ch.cewbNo ? (
                          <div className="inline-flex items-center gap-1.5 h-7 bg-emerald-50 border border-emerald-200 rounded-md px-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                            <span className="text-[11px] font-mono font-semibold text-slate-900">
                              {ch.cewbNo}
                            </span>
                            <a
                              href={ch.cewbUrl || `https://ewaybillgst.gov.in/`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-0.5 h-5 px-1.5 text-[10px] font-semibold text-white bg-brand-primary hover:bg-brand-primary-dark rounded inline-flex items-center gap-0.5 transition-colors"
                              title="Open CEWB on E-Way Bill Portal"
                            >
                              View <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                            {!hasEwbAccess && (
                              <button
                                type="button"
                                onClick={() => setManualCewbChallan(ch)}
                                className="p-0.5 text-slate-500 hover:text-brand-primary transition-colors cursor-pointer"
                                title="Edit CEWB Reference"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ) : !hasEwbAccess ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setManualCewbChallan(ch)}
                            className="h-7 text-[11px] bg-slate-50 hover:bg-brand-primary/10 text-slate-700 hover:text-brand-primary border-slate-300/90 font-semibold px-2.5 flex items-center gap-1 rounded-md shadow-none transition-all"
                          >
                            <Plus className="w-3 h-3" /> Add CEWB No.
                          </Button>
                        ) : (ch.status || 'pending') !== 'pending' ? (
                          <span className="text-xs text-slate-400 font-medium select-none" title="CEWB can only be generated when status is Pending">
                            —
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setCewbModalChallan(ch)}
                            disabled={generatingCewbId !== null}
                            className="h-7 text-[11px] bg-amber-50 hover:bg-amber-100/80 text-amber-900 border-amber-200 font-semibold px-2.5 flex items-center gap-1 rounded-md shadow-none transition-all"
                          >
                            {generatingCewbId === ch._id ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin text-amber-700" /> Generating...
                              </>
                            ) : (
                              <>
                                <Zap className="w-3 h-3 text-amber-600 fill-amber-500" /> Generate CEWB
                              </>
                            )}
                          </Button>
                        )}
                      </td>
                      <td className="py-2 px-3.5">
                        <div className="flex justify-center items-center">
                          <ListActions
                            id={ch._id}
                            moduleName="challans"
                            viewUrl={`/admin/challans/${ch._id}`}
                            editUrl={`/admin/challans/${ch._id}/edit`}
                            printUrl={`/admin/challans/${ch._id}/print`}
                            printInNewTab={false}
                            onDeleted={fetchChallans}
                            hideEdit={!canEdit}
                            hideDelete={!canDelete}
                          />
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
            <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-100 bg-white gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 font-medium">
                  Showing page {page} of {totalPages} ({totalCount} total)
                </span>
                <div className="flex items-center gap-1.5 border-l border-gray-200 pl-3">
                  <span className="text-xs text-gray-500 font-medium">Rows:</span>
                  <select 
                    value={limit}
                    onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                    className="h-8 rounded-md border-gray-200 text-xs px-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-primary"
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
                  disabled={page === 1}
                  variant="outline" 
                  className="h-9 px-3 rounded-[8px] border border-[#64748b59]"
                >
                  <ChevronLeft className="w-4 h-4 mr-0.5" /> Previous
                </Button>
                <Button 
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
                  disabled={page === totalPages || totalPages === 0}
                  variant="outline" 
                  className="h-9 px-3 rounded-[8px] border border-[#64748b59]"
                >
                  Next <ChevronRight className="w-4 h-4 ml-0.5" />
                </Button>
              </div>
            </div>
          ) : null}
          {/* Confirmation Modal for CEWB Generation */}
          {cewbModalChallan && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
              <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
                {/* Modal Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-amber-50/50">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4 fill-amber-600 text-amber-700" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">Generate Consolidated E-Way Bill</h3>
                      <p className="text-[11px] text-slate-500">Government E-Way Bill Portal Integration</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => !generatingCewbId && setCewbModalChallan(null)}
                    disabled={generatingCewbId !== null}
                    className="h-8 w-8 text-slate-400 hover:text-slate-700 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                {/* Modal Body */}
                <div className="p-5 space-y-3.5">
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Are you sure you want to generate Consolidated E-Way Bill (Part-B) for this Challan?
                  </p>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">Challan No:</span>
                      <span className="font-extrabold text-brand-primary uppercase">
                        {cewbModalChallan.branch?.code || 'GL'}-{cewbModalChallan.challanNumber}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">Assigned Vehicle:</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-slate-400" />
                        {cewbModalChallan.truckNo?.vehicleNumber || cewbModalChallan.truckNo || 'Not Assigned'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">Route:</span>
                      <span className="font-semibold text-slate-700">
                        {cewbModalChallan.branch?.name || cewbModalChallan.branch || 'N/A'} ➔ {cewbModalChallan.memoDestinationBranch?.name || cewbModalChallan.memoDestinationBranch || 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">Loaded Bookings:</span>
                      <span className="font-bold text-slate-800">
                        {cewbModalChallan.bookings?.length || 0} LRs
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-amber-700 bg-amber-50/80 p-2.5 rounded-lg border border-amber-200/70">
                    ⚠️ <strong>Note:</strong> This will create an official Consolidated E-Way Bill with the assigned vehicle number on the NIC e-Way Bill portal.
                  </p>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-100 bg-slate-50/50">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCewbModalChallan(null)}
                    disabled={generatingCewbId !== null}
                    className="h-9 px-4 rounded-[8px] text-xs font-semibold text-slate-600 border-gray-300 hover:bg-gray-100"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleConfirmGenerateCewb}
                    disabled={generatingCewbId !== null}
                    className="h-9 px-5 bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-bold rounded-[8px] shadow-sm flex items-center gap-1.5"
                  >
                    {generatingCewbId === cewbModalChallan._id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating...
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5 fill-white" /> Confirm & Generate
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Challan"
        description={`Are you sure you want to delete Challan No: ${deleteTarget?.challanNumber}? This will reset all loaded LRs back to pending.`}
        confirmText="Delete Challan"
        variant="danger"
        isLoading={isDeleting}
        closeOnConfirm={false}
      />

      <ManualCewbModal
        challan={manualCewbChallan}
        onClose={() => setManualCewbChallan(null)}
        onSaved={fetchChallans}
      />
    </div>
  );
}


