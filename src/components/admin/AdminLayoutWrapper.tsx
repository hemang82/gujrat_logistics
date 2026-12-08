'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AdminSidebar } from './AdminSidebar';
import { AdminTopbar } from './AdminTopbar';
import { useUserStore } from '@/store/useUserStore';
import GlobalAnnouncementBar from './GlobalAnnouncementBar';
import { buildRolePath } from '@/lib/roleRoutes';

export function AdminLayoutWrapper({ 
  children, 
  user 
}: { 
  children: React.ReactNode;
  user: any;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const setUser = useUserStore((state) => state.setUser);
  const storeUser = useUserStore((state) => state.user);
  const pathname = usePathname();
  const router = useRouter();
  const cleanPath = (pathname || '').replace(/^\/(admin|logistic|branch)(?=\/|$)/, '') || '/';
  const isPrintPage = cleanPath.endsWith('/print');
  const isBookingViewOrEdit = /^\/bookings\/[a-zA-Z0-9_-]+(\/edit)?$/.test(cleanPath);
  const isLorryHireEdit = /^\/lorry-hire\/[a-zA-Z0-9_-]+(\/edit)?$/.test(cleanPath);
  const hideTopbar = isPrintPage || 
    cleanPath === '/bookings/new' || 
    isBookingViewOrEdit ||
    cleanPath === '/challans/new' || 
    cleanPath === '/challans/crossing/new' || 
    cleanPath === '/lorry-hire/new' ||
    isLorryHireEdit;

  useEffect(() => {
    // 1. Set initial values from NextAuth session
    if (user) {
      setUser({
        id: user.id || '',
        name: user.name || '',
        email: user.email || '',
        role: user.role || '',
        logisticId: user.logisticId || '',
        logisticName: user.logisticName || '',
        branch: user.branch || 'ASL',
        bookingBranch: user.bookingBranch || 'ASLALI',
        ewbApiAccess: user.ewbApiAccess || false,
        permissions: user.permissions || {},
      });
    } else {
      setUser(null);
    }

    // 2. Fetch live data from /api/admin/profile to bypass caching
    fetch('/api/admin/profile')
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Failed to fetch live profile');
      })
      .then((data) => {
        const liveUser = data.user;
        if (liveUser) {
          const branchId = typeof liveUser.branch === 'object' && liveUser.branch !== null 
            ? (liveUser.branch._id || liveUser.branch.id) 
            : liveUser.branch;
            
          const branchName = typeof liveUser.branch === 'object' && liveUser.branch !== null 
            ? liveUser.branch.name 
            : '';

          const bookingBranchId = typeof liveUser.bookingBranch === 'object' && liveUser.bookingBranch !== null 
            ? (liveUser.bookingBranch._id || liveUser.bookingBranch.id) 
            : liveUser.bookingBranch;
            
          const bookingBranchName = typeof liveUser.bookingBranch === 'object' && liveUser.bookingBranch !== null 
            ? liveUser.bookingBranch.name 
            : '';
            
          setUser({
            id: liveUser._id || liveUser.id || user?.id || '',
            name: liveUser.name || user?.name || '',
            email: liveUser.email || user?.email || '',
            role: liveUser.role || user?.role || '',
            logisticId: liveUser.logisticId || user?.logisticId || '',
            logisticName: user?.logisticName || '',
            branch: branchId || user?.branch || '',
            branchName: branchName || '',
            bookingBranch: bookingBranchId || user?.bookingBranch || '',
            bookingBranchName: bookingBranchName || '',
            ewbApiAccess: liveUser.ewbApiAccess ?? user?.ewbApiAccess ?? false,
            permissions: liveUser.permissions ?? user?.permissions ?? {},
          });
        }
      })
      .catch((err) => console.error('Error syncing live profile:', err));
  }, [user, setUser]);

  // Global keyboard shortcuts: Alt+N (New LR) & Alt+C (New Challan)
  useEffect(() => {
    const activeUser = storeUser || user;
    const role = activeUser?.role;
    if (!role || role === 'superadmin') return;

    const newLrPath = buildRolePath('/bookings/new', role);
    const newChallanPath = buildRolePath('/challans/new', role);

    // Pre-warm routes so shortcut navigation is instant
    router.prefetch(newLrPath);
    router.prefetch(newChallanPath);

    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if (e.repeat || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const key = e.key.toLowerCase();

      if (key === 'n') {
        const canCreateBooking = role === 'logistic' || activeUser?.permissions?.bookings?.canCreate !== false;
        if (!canCreateBooking || cleanPath === '/bookings/new') return;
        e.preventDefault();
        router.push(newLrPath);
      } else if (key === 'c') {
        const canCreateChallan = role === 'logistic' || activeUser?.permissions?.challans?.canCreate !== false;
        if (!canCreateChallan || cleanPath === '/challans/new') return;
        e.preventDefault();
        router.push(newChallanPath);
      }
    };

    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, [storeUser, user, cleanPath, router]);

  return (
    <div className="min-h-screen print:min-h-0 bg-brand-bg print:bg-white relative font-inter">
      {/* Overlay for mobile when sidebar is open */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <GlobalAnnouncementBar />

      {/* Main Content wrapper */}
      <div className="flex flex-col min-h-screen print:min-h-0 print:block lg:ml-56 transition-all duration-300 print:ml-0 min-w-0 w-full lg:w-auto pt-0">
        {!hideTopbar && (
          <AdminTopbar 
            user={user} 
            onMenuClick={() => setSidebarOpen(true)} 
          />
        )}
        <main className={`flex-1 ${isPrintPage ? 'p-2 sm:p-4' : 'px-2 sm:px-3 md:px-4 py-2.5 sm:py-3'} overflow-x-hidden w-full max-w-full print:p-0 print:m-0`}>
          {children}
        </main>
      </div>
    </div>
  );
}
