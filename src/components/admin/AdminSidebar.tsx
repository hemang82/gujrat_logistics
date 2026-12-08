'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  PackageSearch, 
  Truck, 
  ReceiptText, 
  BarChart3,
  LogOut,
  CarFront,
  Contact,
  Wallet,
  BriefcaseBusiness,
  ChevronDown,
  X,
  MapPin,
  FileText,
  Database,
  Box,
  Activity,
  Building2,
  Megaphone,
  Printer
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserStore } from '@/store/useUserStore';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { buildRolePath } from '@/lib/roleRoutes';
import { prefetchLive } from '@/lib/liveCache';

function getPrefetchApiUrl(href: string): string | null {
  const clean = href.replace(/^\/(admin|logistic|branch)/, '') || '/dashboard';
  if (clean === '/challans') return '/api/admin/challans?search=&status=&branch=&date=&page=1&limit=10&bookingCrossing=Booking';
  if (clean === '/challans/crossing') return '/api/admin/challans?search=&status=&branch=&date=&page=1&limit=10&bookingCrossing=Crossing';
  if (clean === '/lorry-hire') return '/api/admin/lorry-hire?search=&status=&date=&branch=&page=1&limit=10';
  if (clean === '/delivery/delivery-entry') return '/api/admin/delivery/delivery-entry?search=&page=1&limit=10&status=out_for_delivery';
  if (clean === '/delivery/cash-collection') return '/api/admin/delivery/cash-collection?search=&page=1&limit=10';
  if (clean === '/bookings') return '/api/admin/bookings';
  return null;
}

export function AdminSidebar({ isOpen = false, onClose }: { isOpen?: boolean, onClose?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUserStore();
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = React.useState(false);

  const handleHoverPrefetch = (href: string) => {
    if (!href) return;
    router.prefetch(href);
    const apiUrl = getPrefetchApiUrl(href);
    if (apiUrl) prefetchLive(apiUrl);
  };

  const toRoleHref = (p: string) => buildRolePath(p, user?.role);
  const cleanPath = pathname.replace(/^\/(admin|logistic|branch)/, '') || '/dashboard';

  // Helper to determine if a route is active
  const isRouteActive = (href: string, exact = false, excludePaths: string[] = []) => {
    const cleanHref = href.replace(/^\/(admin|logistic|branch)/, '') || '/dashboard';
    if (exact) {
      return pathname === href || cleanPath === cleanHref;
    }
    const isActive = pathname.startsWith(href) || cleanPath.startsWith(cleanHref);
    if (isActive && excludePaths.length > 0) {
      for (const exclude of excludePaths) {
        const cleanExclude = exclude.replace(/^\/(admin|logistic|branch)/, '');
        if (pathname.startsWith(exclude) || cleanPath.startsWith(cleanExclude)) {
          return false;
        }
      }
    }
    return isActive;
  };

  const isFleetActive = cleanPath.startsWith('/fleet') || cleanPath.startsWith('/expenses');
  const isBookingActive = cleanPath.startsWith('/bookings') || cleanPath.startsWith('/challans') || cleanPath.startsWith('/lorry-hire');
  const isMasterActive = cleanPath.startsWith('/branches') || cleanPath.startsWith('/clients') || cleanPath.startsWith('/agents') || cleanPath.startsWith('/masters');
  const isDeliveryActive = cleanPath.startsWith('/delivery');
  const isAccountsActive = cleanPath.startsWith('/accounts');
  const isReportsActive = cleanPath.startsWith('/reports');

  const [isFleetOpen, setIsFleetOpen] = React.useState(isFleetActive);
  const [isBookingOpen, setIsBookingOpen] = React.useState(isBookingActive);
  const [isMasterOpen, setIsMasterOpen] = React.useState(isMasterActive);
  const [isDeliveryOpen, setIsDeliveryOpen] = React.useState(isDeliveryActive);
  const [isAccountsOpen, setIsAccountsOpen] = React.useState(isAccountsActive);
  const [isReportsOpen, setIsReportsOpen] = React.useState(isReportsActive);

  // Auto expand when matching route is loaded/reloaded
  React.useEffect(() => {
    if (isFleetActive) {
      setIsFleetOpen(true);
    }
  }, [pathname, isFleetActive]);

  React.useEffect(() => {
    if (isBookingActive) {
      setIsBookingOpen(true);
    }
  }, [pathname, isBookingActive]);

  React.useEffect(() => {
    if (isMasterActive) {
      setIsMasterOpen(true);
    }
  }, [pathname, isMasterActive]);

  React.useEffect(() => {
    if (isDeliveryActive) {
      setIsDeliveryOpen(true);
    }
  }, [pathname, isDeliveryActive]);

  React.useEffect(() => {
    if (isAccountsActive) {
      setIsAccountsOpen(true);
    }
  }, [pathname, isAccountsActive]);

  React.useEffect(() => {
    if (isReportsActive) {
      setIsReportsOpen(true);
    }
  }, [pathname, isReportsActive]);

  const navItems: any[] = [];

  navItems.push({ name: 'Dashboard', href: toRoleHref('/dashboard'), icon: <LayoutDashboard className="w-5 h-5" />, isDropdown: false });

  if (user?.role === 'superadmin') {
    navItems.push({ name: 'Logistics', href: toRoleHref('/logistics'), icon: <Building2 className="w-5 h-5" />, isDropdown: false });
  } else {
    if (user?.role === 'logistic') {
      navItems.push({ name: 'Branch Logins', href: toRoleHref('/users'), icon: <Contact className="w-5 h-5" />, isDropdown: false });
    }

    // For logistic and branch_user
    const bookingChildren: { name: string; href: string; exact: boolean; excludePaths?: string[] }[] = [
      { name: 'LR / Bilti', href: toRoleHref('/bookings'), exact: false }
    ];

    if (user?.role === 'superadmin' || user?.role === 'logistic' || user?.permissions?.challans?.canView !== false) {
      bookingChildren.push(
        { name: 'Lorry Challan', href: toRoleHref('/challans'), exact: false, excludePaths: [toRoleHref('/challans/crossing')] },
        { name: 'Crossing Memo', href: toRoleHref('/challans/crossing'), exact: false }
      );
    }

    if (user?.ewbApiAccess) {
      bookingChildren.push({ name: 'Consolidated EWB', href: toRoleHref('/ewaybills/consolidated'), exact: false });
    }

    bookingChildren.push({ name: 'Lorry Hire', href: toRoleHref('/lorry-hire'), exact: false });

    navItems.push({ 
      name: 'Booking', 
      icon: <PackageSearch className="w-5 h-5" />, 
      isDropdown: true,
      isOpen: isBookingOpen,
      setIsOpen: setIsBookingOpen,
      isActive: isBookingActive,
      children: bookingChildren
    });
    
    navItems.push({ 
      name: 'Delivery', 
      icon: <Box className="w-5 h-5" />, 
      isDropdown: true,
      isOpen: isDeliveryOpen,
      setIsOpen: setIsDeliveryOpen,
      isActive: isDeliveryActive,
      children: [
        { name: 'Dispatch & QR Tracking', href: toRoleHref('/delivery/dispatch-tracking'), exact: false },
        { name: 'Receive Memo', href: toRoleHref('/delivery/receive-memo'), exact: false },
        { name: 'Delivery Entry', href: toRoleHref('/delivery/delivery-entry'), exact: false },
        { name: 'Cash Collection', href: toRoleHref('/delivery/cash-collection'), exact: false },
      ]
    });

    if (user?.role === 'logistic') {
      navItems.push({ 
        name: 'Master', 
        icon: <Database className="w-5 h-5" />, 
        isDropdown: true,
        isOpen: isMasterOpen,
        setIsOpen: setIsMasterOpen,
        isActive: isMasterActive,
        children: [
          { name: 'Branches', href: toRoleHref('/branches'), exact: false },
          { name: 'Clients', href: toRoleHref('/clients'), exact: false },
          { name: 'Agents', href: toRoleHref('/agents'), exact: false },
          { name: 'PKG & Items', href: toRoleHref('/masters'), exact: false },
        ]
      });

      navItems.push({ 
        name: 'Fleet & Vehicles', 
        icon: <Truck className="w-5 h-5" />, 
        isDropdown: true,
        isOpen: isFleetOpen,
        setIsOpen: setIsFleetOpen,
        isActive: isFleetActive,
        children: [
          { name: 'Dashboard', href: toRoleHref('/fleet'), exact: true },
          { name: 'All Trucks', href: toRoleHref('/fleet/vehicles'), exact: false },
          { name: 'All Drivers', href: toRoleHref('/fleet/drivers'), exact: false },
          { name: 'Truck Expenses', href: toRoleHref('/expenses'), exact: false },
        ]
      });

      navItems.push({ 
        name: 'Accounts', 
        icon: <Wallet className="w-5 h-5" />, 
        isDropdown: true,
        isOpen: isAccountsOpen,
        setIsOpen: setIsAccountsOpen,
        isActive: isAccountsActive,
        children: [
          { name: 'Branch Ledger', href: toRoleHref('/accounts/branch-ledger'), exact: false },
        ]
      });
    } else {
      // branch_user
      navItems.push({ 
        name: 'Master', 
        icon: <Database className="w-5 h-5" />, 
        isDropdown: true,
        isOpen: isMasterOpen,
        setIsOpen: setIsMasterOpen,
        isActive: isMasterActive,
        children: [
          { name: 'Branches', href: toRoleHref('/branches'), exact: false },
          { name: 'Clients', href: toRoleHref('/clients'), exact: false },
          { name: 'Agents', href: toRoleHref('/agents'), exact: false },
          { name: 'PKG & Items', href: toRoleHref('/masters'), exact: false },
        ]
      });

      navItems.push({ 
        name: 'Fleet & Vehicles', 
        icon: <Truck className="w-5 h-5" />, 
        isDropdown: true,
        isOpen: isFleetOpen,
        setIsOpen: setIsFleetOpen,
        isActive: isFleetActive,
        children: [
          { name: 'Dashboard', href: toRoleHref('/fleet'), exact: true },
          { name: 'All Trucks', href: toRoleHref('/fleet/vehicles'), exact: false },
          { name: 'All Drivers', href: toRoleHref('/fleet/drivers'), exact: false },
          { name: 'Truck Expenses', href: toRoleHref('/expenses'), exact: false },
        ]
      });

      navItems.push({ 
        name: 'Accounts', 
        icon: <Wallet className="w-5 h-5" />, 
        isDropdown: true,
        isOpen: isAccountsOpen,
        setIsOpen: setIsAccountsOpen,
        isActive: isAccountsActive,
        children: [
          { name: 'Branch Ledger', href: toRoleHref('/accounts/branch-ledger'), exact: false },
        ]
      });
    }
  }

  if (user?.role === 'superadmin' || user?.role === 'logistic' || user?.role === 'branch_user' || user?.role === 'branch') {
    navItems.push({ 
      name: 'Reports', 
      icon: <FileText className="w-5 h-5" />, 
      isDropdown: true,
      isOpen: isReportsOpen,
      setIsOpen: setIsReportsOpen,
      isActive: isReportsActive,
      children: [
        { name: '📊 All Reports Hub', href: toRoleHref('/reports'), exact: true },
        { name: 'Daily Booking Register', href: toRoleHref('/reports/daily-booking'), exact: false },
        { name: 'Left Booking', href: toRoleHref('/reports/left-booking'), exact: false },
        { name: 'Booking Summary', href: toRoleHref('/reports/booking-summary'), exact: false },
        { name: 'GST Tax Register', href: toRoleHref('/reports/gst-tax'), exact: false },
        { name: 'Charges Register', href: toRoleHref('/reports/charges'), exact: false },
        { name: 'Memo Report', href: toRoleHref('/reports/memo'), exact: false },
        { name: 'Lorry Hire Report', href: toRoleHref('/reports/lorry-hire'), exact: false },
        { name: 'Invoice & Billing (TBB)', href: toRoleHref('/reports/invoice'), exact: false },
      ]
    });
  }
  
  if (user?.role === 'logistic' || user?.role === 'branch_user' || user?.role === 'branch') {
    navItems.push({ name: 'Help & Support', href: toRoleHref('/support'), icon: <Contact className="w-5 h-5" />, isDropdown: false });
  }

  if (user?.role === 'logistic') {
    navItems.push({ name: 'Billing', href: toRoleHref('/billing'), icon: <ReceiptText className="w-5 h-5" />, isDropdown: false });
    navItems.push({ name: 'Print Settings', href: toRoleHref('/settings/print-stationery'), icon: <Printer className="w-5 h-5" />, isDropdown: false });
  }

  if (user?.role === 'superadmin') {
    navItems.push({ name: 'Announcements', href: toRoleHref('/announcements'), icon: <Megaphone className="w-5 h-5" />, isDropdown: false });
    navItems.push({ name: 'Support Tickets', href: toRoleHref('/support-tickets'), icon: <Contact className="w-5 h-5" />, isDropdown: false });
    navItems.push({ name: 'Demo Requests', href: toRoleHref('/demo-requests'), icon: <BriefcaseBusiness className="w-5 h-5" />, isDropdown: false });
    navItems.push({ name: 'E-Way Bill Tester', href: toRoleHref('/ewaybills/test'), icon: <FileText className="w-5 h-5" />, isDropdown: false });
    navItems.push({ name: 'API Logs', href: toRoleHref('/api-logs'), icon: <Activity className="w-5 h-5" />, isDropdown: false });
  }

  return (
    <div className={`w-56 h-screen bg-white border-r border-gray-100 flex flex-col fixed left-0 top-0 z-50 print:hidden transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
      {/* Logo */}
      <div className="h-16 px-5 border-b border-gray-100 flex items-center justify-between shrink-0">
        <Link href={toRoleHref("/dashboard")} className="flex items-center" onClick={() => onClose && onClose()}>
          <div className="h-10 w-40 relative flex items-center justify-start">
            <img src="/main_logo.svg" alt="Trust Logistic Logo" className="w-full h-full object-contain origin-left" />
          </div>
        </Link>
        {onClose && (
          <button onClick={onClose} className="lg:hidden text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-5 px-4 flex flex-col gap-1.5">
        {navItems.map((item, idx) => {
          if (item.isDropdown) {
            return (
              <div key={idx} className="flex flex-col gap-1">
                <button
                  onClick={() => item.setIsOpen?.(!item.isOpen)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-300 font-medium text-sm group ${
                    item.isActive
                      ? 'bg-brand-primary text-white shadow-sm shadow-brand-primary/20'
                      : 'text-gray-600 hover:bg-brand-primary/5 hover:text-brand-primary'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {item.icon}
                    {item.name}
                  </div>
                  <ChevronDown 
                    className={`w-4 h-4 transition-transform duration-200 ${item.isOpen ? 'rotate-180' : ''}`} 
                  />
                </button>
                
                <AnimatePresence initial={false}>
                  {item.isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: 'easeInOut' }}
                      className="overflow-hidden flex flex-col gap-1 pl-9 mt-1"
                    >
                      {item.children?.map((child: any) => {
                        const isChildActive = isRouteActive(child.href, child.exact, child.excludePaths);
                        return (
                          <Link
                            key={child.name}
                            href={child.href}
                            prefetch={true}
                            onMouseEnter={() => handleHoverPrefetch(child.href)}
                            onClick={() => onClose && onClose()}
                            className={`block px-3 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                              isChildActive 
                                ? 'bg-brand-primary/10 text-brand-primary font-semibold' 
                                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                            }`}
                          >
                            {child.name}
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          } else {
            const isActive = isRouteActive(item.href || '');
            return (
              <Link 
                key={item.href} 
                href={item.href || ''}
                prefetch={true}
                onMouseEnter={() => handleHoverPrefetch(item.href || '')}
                onClick={() => onClose && onClose()}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 font-medium text-sm group ${
                  isActive 
                    ? 'bg-brand-primary text-white shadow-sm shadow-brand-primary/20' 
                    : 'text-gray-600 hover:bg-brand-primary/5 hover:text-brand-primary'
                }`}
              >
                {item.icon}
                {item.name}
              </Link>
            );
          }
        })}
      </div>

      {/* Footer: Logout & Panel Indicator Badge */}
      <div className="p-3.5 border-t border-gray-100 flex flex-col gap-2 bg-slate-50/50">
        <Button 
          variant="ghost" 
          className="w-full flex items-center justify-start gap-3 text-red-500 hover:text-red-600 hover:bg-red-50 h-11 rounded-xl font-medium px-3.5 transition-colors"
          onClick={() => setIsLogoutDialogOpen(true)}
        >
          <LogOut className="w-4.5 h-4.5" />
          Logout
        </Button>

        {/* Panel Indicator Badge (Positioned directly below Logout, Text-only without icons, perfectly centered) */}
        <div className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold uppercase shadow-2xs text-center flex items-center justify-center
          ${user?.role === 'superadmin' ? 'bg-amber-50 border-amber-200 text-amber-700' : 
            user?.role === 'logistic' ? 'bg-blue-50 border-blue-200 text-blue-700' : 
            'bg-emerald-50 border-emerald-200 text-emerald-800'}
        `}>
          <span className="w-full text-center block tracking-wide">
            {user?.role === 'superadmin' && 'Super Admin Panel'}
            {user?.role === 'logistic' && 'Logistic Panel'}
            {(user?.role === 'branch_user' || user?.role === 'branch') && 'Branch Panel'}
            {!user?.role && 'Loading Panel...'}
          </span>
        </div>
      </div>

      <ConfirmDialog 
        isOpen={isLogoutDialogOpen}
        onClose={() => setIsLogoutDialogOpen(false)}
        onConfirm={() => signOut({ callbackUrl: '/login' })}
        title="Confirm Logout"
        description="Are you sure you want to log out of your workspace? You will need to sign in again to access the dashboard."
        confirmText="Log Out"
        variant="danger"
      />
    </div>
  );
}
