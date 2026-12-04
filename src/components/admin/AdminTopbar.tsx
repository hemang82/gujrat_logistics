'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  User,
  Menu,
  X,
  FileText,
  Truck,
  Printer,
  Loader2,
  Plus,
  PackageCheck,
  Banknote,
  CornerDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/useUserStore';
import { buildRolePath } from '@/lib/roleRoutes';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { formatDate } from '@/lib/dateUtils';
import { formatCurrency } from '@/lib/currencyUtils';

export function AdminTopbar({ user, onMenuClick }: { user: any; onMenuClick?: () => void }) {
  const storeUser = useUserStore((state) => state.user);
  const activeUser = storeUser || user;
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'lr' | 'challan'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<{ bookings: any[]; challans: any[] }>({
    bookings: [],
    challans: [],
  });
  const [activeIndex, setActiveIndex] = useState(0);

  const modalInputRef = useRef<HTMLInputElement>(null);

  const quickActions = [
    {
      label: 'New LR / Bilti',
      sub: 'Create a new consignment note',
      href: buildRolePath('/bookings/new', activeUser?.role),
      icon: Plus,
      shortcut: 'Alt N',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    },
    {
      label: 'New Lorry Challan',
      sub: 'Dispatch LRs in a truck memo',
      href: buildRolePath('/challans/new', activeUser?.role),
      icon: Truck,
      shortcut: 'Alt C',
      color: 'bg-sky-50 text-sky-700 border-sky-200/80',
    },
    {
      label: 'Delivery Entry',
      sub: 'Mark parcels as delivered',
      href: buildRolePath('/delivery/delivery-entry', activeUser?.role),
      icon: PackageCheck,
      shortcut: null,
      color: 'bg-violet-50 text-violet-700 border-violet-200/80',
    },
    {
      label: 'Cash Collection',
      sub: 'Collect To-Pay freight payments',
      href: buildRolePath('/delivery/cash-collection', activeUser?.role),
      icon: Banknote,
      shortcut: null,
      color: 'bg-amber-50 text-amber-700 border-amber-200/80',
    },
  ];

  const visibleBookings = activeTab === 'challan' ? [] : results.bookings;
  const visibleChallans = activeTab === 'lr' ? [] : results.challans;

  const flatItems =
    query.trim().length === 0
      ? quickActions.map((a) => ({ href: a.href }))
      : [
          ...visibleBookings.map((b) => ({
            href: buildRolePath(`/bookings/${b._id}`, activeUser?.role),
          })),
          ...visibleChallans.map((c) => {
            const base = c.bookingCrossing === 'Crossing' ? `/challans/crossing/${c._id}` : `/challans/${c._id}`;
            return { href: buildRolePath(base, activeUser?.role) };
          }),
        ];

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Focus input when Command Palette opens, and reset state when it closes
  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
      setTimeout(() => modalInputRef.current?.focus(), 20);
    } else {
      setQuery('');
      setResults({ bookings: [], challans: [] });
      setActiveTab('all');
      setActiveIndex(0);
    }
  }, [isOpen]);

  // Debounced live global search
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ bookings: [], challans: [] });
      setIsLoading(false);
      setActiveIndex(0);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/global-search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        setResults({
          bookings: data.bookings || [],
          challans: data.challans || [],
        });
        setActiveIndex(0);
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setResults({ bookings: [], challans: [] });
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen]);

  const navigateTo = (href: string) => {
    setIsOpen(false);
    router.push(href);
  };

  const handleModalKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (flatItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatItems[activeIndex >= 0 ? activeIndex : 0];
      if (target) navigateTo(target.href);
    }
  };

  const hasResults = visibleBookings.length > 0 || visibleChallans.length > 0;

  return (
    <>
      <div className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30 print:hidden shrink-0">
        <div className="flex items-center gap-3">
          {onMenuClick && (
            <button
              onClick={onMenuClick}
              className="lg:hidden p-2 -ml-2 text-gray-500 hover:text-brand-primary transition-colors rounded-lg hover:bg-gray-50"
            >
              <Menu className="w-6 h-6" />
            </button>
          )}

          {/* Mobile Panel Indicator */}
          <div className="lg:hidden">
            <div
              className={`px-2 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm
              ${
                activeUser?.role === 'superadmin'
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : activeUser?.role === 'logistic'
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-green-50 border-green-200 text-green-700'
              }
            `}
            >
              {activeUser?.role === 'superadmin' && <span>Super Admin</span>}
              {activeUser?.role === 'logistic' && <span>Logistic</span>}
              {(activeUser?.role === 'branch_user' || activeUser?.role === 'branch') && <span>Branch</span>}
            </div>
          </div>

          {/* SaaS Command Search Trigger */}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="hidden sm:flex items-center justify-between w-64 sm:w-80 md:w-96 h-9 px-3 rounded-lg bg-slate-50/90 hover:bg-slate-100/80 border border-slate-200/90 hover:border-slate-300 text-xs text-slate-500 transition-all cursor-pointer group"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-primary transition-colors shrink-0" />
              <span className="truncate">Search LR No, Challan, Party, Vehicle...</span>
            </span>
            <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 bg-white border border-slate-200/90 rounded shadow-2xs shrink-0">
              Ctrl K
            </kbd>
          </button>

          {/* Mobile Search Button */}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="sm:hidden p-2 rounded-lg text-slate-500 hover:text-brand-primary hover:bg-slate-50 transition-colors"
            title="Search LR & Challans"
          >
            <Search className="w-5 h-5" />
          </button>
        </div>

        {/* Center: Active Company / Workspace Indicator */}
        <div className="flex-1 flex items-center justify-center px-2 min-w-0">
          {(activeUser?.logisticName || activeUser?.role === 'superadmin') && (
            <div className="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200/90 max-w-[260px] lg:max-w-[340px]">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-primary shrink-0" />
              <span className="text-xs font-semibold text-slate-700 truncate tracking-tight">
                {activeUser?.role === 'superadmin' ? 'Trust Logistic — Super Admin' : activeUser.logisticName}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-6">
          <Link
            href={buildRolePath('/profile', activeUser?.role)}
            className="flex items-center gap-2.5 cursor-pointer hover:bg-slate-50 px-2.5 py-1.5 rounded-xl transition-colors"
          >
            <div className="hidden md:flex items-center gap-2.5">
              <span className="text-[13px] font-semibold text-slate-800 whitespace-nowrap">
                {activeUser?.name || 'Admin User'}
              </span>
              {activeUser?.bookingBranchName || activeUser?.branchName || activeUser?.bookingBranch ? (
                <span className="h-6 inline-flex items-center justify-center bg-brand-primary/10 text-brand-primary border border-brand-primary/20 px-2.5 rounded-md text-[11px] font-semibold uppercase tracking-wider">
                  {activeUser.bookingBranchName || activeUser.branchName || activeUser.bookingBranch}
                </span>
              ) : (
                <span className="h-6 inline-flex items-center justify-center bg-slate-100 text-slate-600 border border-slate-200 px-2.5 rounded-md text-[11px] font-semibold uppercase tracking-wider">
                  {activeUser?.role || 'Admin'}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-brand-primary/10 text-brand-primary border border-brand-primary/20 flex items-center justify-center font-semibold text-xs shrink-0">
              {activeUser?.name ? activeUser.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
            </div>
          </Link>
        </div>
      </div>

      {/* SaaS Command Palette Modal (Portal to document.body to escape sticky z-30 stacking context) */}
      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-slate-900/45 backdrop-blur-[3px] flex items-start justify-center pt-[10vh] px-4 print:hidden animate-in fade-in duration-150"
            onClick={() => setIsOpen(false)}
          >
            <div
              className="w-full max-w-2xl bg-white border border-slate-300/90 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200/80 bg-white">
              <Search className="w-4.5 h-4.5 text-brand-primary shrink-0" />
              <input
                ref={modalInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleModalKeyDown}
                placeholder="Type LR number (e.g. 1012), Challan (ASLA-801), Party, Vehicle..."
                className="flex-1 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {isLoading && <Loader2 className="w-4 h-4 animate-spin text-brand-primary shrink-0" />}
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResults({ bookings: [], challans: [] });
                    modalInputRef.current?.focus();
                  }}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  title="Clear"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-2 py-1 text-[11px] font-medium text-slate-500 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors"
              >
                Esc
              </button>
            </div>

            {/* Filter Tabs (shown when searching) */}
            {query.trim().length > 0 && (
              <div className="px-4 py-2 bg-slate-50/70 border-b border-slate-200/80 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('all');
                    setActiveIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    activeTab === 'all'
                      ? 'bg-white text-slate-900 border border-slate-300/80 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  All ({results.bookings.length + results.challans.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('lr');
                    setActiveIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    activeTab === 'lr'
                      ? 'bg-white text-brand-primary border border-slate-300/80 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  LR / Bilti ({results.bookings.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('challan');
                    setActiveIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    activeTab === 'challan'
                      ? 'bg-white text-brand-primary border border-slate-300/80 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Challans ({results.challans.length})
                </button>
              </div>
            )}

            {/* Results / Quick Actions Body */}
            <div className="max-h-[420px] overflow-y-auto">
              {query.trim().length === 0 ? (
                <div className="p-3">
                  <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Quick Actions
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {quickActions.map((action, idx) => {
                      const Icon = action.icon;
                      const isHighlighted = activeIndex === idx;
                      return (
                        <button
                          key={action.label}
                          type="button"
                          onClick={() => navigateTo(action.href)}
                          onMouseEnter={() => setActiveIndex(idx)}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isHighlighted
                              ? 'bg-brand-primary/[0.05] border-brand-primary/40'
                              : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/60'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${action.color}`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-900">{action.label}</p>
                            <p className="text-[11px] text-slate-500 truncate">{action.sub}</p>
                          </div>
                          {action.shortcut ? (
                            <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 bg-slate-100 border border-slate-200/90 rounded shrink-0">
                              {action.shortcut}
                            </kbd>
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : isLoading && !hasResults ? (
                <div className="px-4 py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
                  Searching across LR &amp; Challans...
                </div>
              ) : !hasResults ? (
                <div className="px-4 py-12 text-center">
                  <p className="text-sm font-medium text-slate-700">No matching results found</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Try searching by LR number, Challan code (e.g. ASLA-801), Consignor, Consignee, or Truck No.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200/80">
                  {/* LR / Bilti Section */}
                  {visibleBookings.length > 0 && (
                    <div className="py-1.5">
                      <div className="px-4 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/60">
                        <FileText className="w-3.5 h-3.5 text-brand-primary" />
                        LR / Bilti
                      </div>
                      <div className="divide-y divide-slate-100">
                        {visibleBookings.map((b, idx) => {
                          const viewHref = buildRolePath(`/bookings/${b._id}`, activeUser?.role);
                          const printHref = buildRolePath(`/bookings/${b._id}/print`, activeUser?.role);
                          const isHighlighted = activeIndex === idx;
                          const payLabel =
                            b.paymentCondition === 'to_pay'
                              ? 'TO PAY'
                              : b.paymentCondition === 'tbb'
                              ? 'TBB'
                              : 'PAID';
                          return (
                            <div
                              key={b._id}
                              onClick={() => navigateTo(viewHref)}
                              onMouseEnter={() => setActiveIndex(idx)}
                              className={`px-4 py-2.5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                                isHighlighted ? 'bg-brand-primary/[0.06]' : 'hover:bg-slate-50/80'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[13px] font-semibold text-brand-primary">
                                    LR-{b.lrNumber}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/80">
                                    {payLabel}
                                  </span>
                                  <span className="text-xs font-semibold text-slate-900 tabular-nums">
                                    {formatCurrency(b.charges?.totalAmount || 0, { decimals: 0 })}
                                  </span>
                                  <span className="text-[11px] text-slate-400 tabular-nums">
                                    • {formatDate(b.bookingDate)}
                                  </span>
                                  {(b.bookingBranch?.code || b.destinationBranch?.name) && (
                                    <span className="text-[11px] text-slate-500 font-medium capitalize">
                                      • {b.bookingBranch?.code || b.bookingBranch?.name || ''} →{' '}
                                      {b.destinationBranch?.name || ''}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-600 truncate">
                                  <span className="font-medium text-slate-800">{b.consignor?.name || 'N/A'}</span>
                                  <span className="mx-1.5 text-slate-400">→</span>
                                  <span className="font-medium text-slate-800">{b.consignee?.name || 'N/A'}</span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <StatusBadge status={b.status || 'pending'} />
                                <Link
                                  href={printHref}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setIsOpen(false);
                                  }}
                                  className="h-7 px-2 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-brand-primary hover:border-brand-primary/40 inline-flex items-center gap-1 text-[11px] font-medium transition-colors"
                                  title="Print LR"
                                >
                                  <Printer className="w-3 h-3" />
                                  Print
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Challan / Crossing Section */}
                  {visibleChallans.length > 0 && (
                    <div className="py-1.5">
                      <div className="px-4 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/60">
                        <Truck className="w-3.5 h-3.5 text-brand-primary" />
                        Challans &amp; Crossing
                      </div>
                      <div className="divide-y divide-slate-100">
                        {visibleChallans.map((c, idx) => {
                          const flatIdx = visibleBookings.length + idx;
                          const base =
                            c.bookingCrossing === 'Crossing'
                              ? `/challans/crossing/${c._id}`
                              : `/challans/${c._id}`;
                          const viewHref = buildRolePath(base, activeUser?.role);
                          const printHref = buildRolePath(`${base}/print`, activeUser?.role);
                          const isHighlighted = activeIndex === flatIdx;
                          return (
                            <div
                              key={c._id}
                              onClick={() => navigateTo(viewHref)}
                              onMouseEnter={() => setActiveIndex(flatIdx)}
                              className={`px-4 py-2.5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                                isHighlighted ? 'bg-brand-primary/[0.06]' : 'hover:bg-slate-50/80'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[13px] font-semibold text-brand-primary uppercase">
                                    {c.branch?.code || 'GL'}-{c.challanNumber}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                      c.bookingCrossing === 'Crossing'
                                        ? 'bg-violet-50 text-violet-700 border-violet-200'
                                        : 'bg-sky-50 text-sky-700 border-sky-200'
                                    }`}
                                  >
                                    {c.bookingCrossing || 'Booking'}
                                  </span>
                                  <span className="text-[11px] text-slate-400 tabular-nums">
                                    • {formatDate(c.challanDate)}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 truncate">
                                  <span className="font-medium text-slate-800">
                                    {c.truckNo?.vehicleNumber || 'No Vehicle'}
                                  </span>
                                  {c.driverName?.name ? ` • ${c.driverName.name}` : ''}
                                  {c.memoDestinationBranch?.name ? (
                                    <>
                                      <span className="mx-1.5 text-slate-400">→</span>
                                      <span className="font-medium text-slate-800">
                                        {c.memoDestinationBranch.name}
                                      </span>
                                    </>
                                  ) : null}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <StatusBadge status={c.status || 'dispatched'} />
                                <Link
                                  href={printHref}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setIsOpen(false);
                                  }}
                                  className="h-7 px-2 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-brand-primary hover:border-brand-primary/40 inline-flex items-center gap-1 text-[11px] font-medium transition-colors"
                                  title="Print Challan"
                                >
                                  <Printer className="w-3 h-3" />
                                  Print
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2 bg-slate-50/90 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-medium">
                    ↑↓
                  </kbd>
                  Navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-medium inline-flex items-center">
                    <CornerDownLeft className="w-2.5 h-2.5" />
                  </kbd>
                  Open
                </span>
              </div>
              <span>Global Search • LR &amp; Challans</span>
            </div>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
