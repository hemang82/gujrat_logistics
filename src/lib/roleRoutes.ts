/**
 * Role-Based Route Utilities
 * Handles clean URL mapping:
 * - Branch Users: /dashboard, /bookings, /challans, /delivery, etc.
 * - Logistic Transporters: /logistic/dashboard, /logistic/bookings, etc.
 * - Super Admin: /admin/dashboard, /admin/logistics, /admin/users, etc.
 */

export const DASHBOARD_APP_PATHS = [
  'dashboard',
  'bookings',
  'challans',
  'delivery',
  'accounts',
  'reports',
  'fleet',
  'expenses',
  'lorry-hire',
  'branches',
  'clients',
  'agents',
  'masters',
  'users',
  'logistics',
  'billing',
  'ewaybills',
  'profile',
  'settings',
  'support',
  'support-tickets',
  'announcements',
  'api-logs',
  'demo-requests',
] as const;

export type AppBasePath = typeof DASHBOARD_APP_PATHS[number];

/**
 * Returns the URL prefix for a given user role.
 * - branch / branch_user -> '' (root paths: /dashboard, /bookings, etc.)
 * - logistic -> '/logistic'
 * - superadmin / admin / default -> '/admin'
 */
export function getRolePrefix(role?: string | null): string {
  if (role === 'branch' || role === 'branch_user') {
    return '';
  }
  if (role === 'logistic') {
    return '/logistic';
  }
  return '/admin';
}

/**
 * Returns the home/dashboard route for a given user role.
 */
export function getDashboardUrl(role?: string | null): string {
  const prefix = getRolePrefix(role);
  return `${prefix}/dashboard`;
}

/**
 * Normalizes any internal route to the correct role-prefixed path.
 * Examples:
 * - buildRolePath('/bookings', 'branch') -> '/bookings'
 * - buildRolePath('/admin/bookings', 'branch') -> '/bookings'
 * - buildRolePath('/bookings', 'logistic') -> '/logistic/bookings'
 * - buildRolePath('/admin/bookings', 'superadmin') -> '/admin/bookings'
 */
export function buildRolePath(path: string, role?: string | null): string {
  if (!path) return getDashboardUrl(role);
  
  // Strip existing known prefixes (/admin, /logistic, /branch) — exact segment match only
  let cleanPath = path;
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    cleanPath = cleanPath.slice('/admin'.length);
  } else if (cleanPath === '/logistic' || cleanPath.startsWith('/logistic/')) {
    cleanPath = cleanPath.slice('/logistic'.length);
  } else if (cleanPath === '/branch' || cleanPath.startsWith('/branch/')) {
    cleanPath = cleanPath.slice('/branch'.length);
  }

  // Ensure leading slash
  if (!cleanPath.startsWith('/')) {
    cleanPath = '/' + cleanPath;
  }

  const prefix = getRolePrefix(role);
  return `${prefix}${cleanPath}`;
}

/**
 * Checks if a given pathname belongs to the dashboard application.
 */
export function isDashboardAppPath(pathname: string): boolean {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return false;
  
  const first = segments[0];
  if (first === 'admin' || first === 'logistic' || first === 'branch') {
    if (segments.length > 1) {
      return (DASHBOARD_APP_PATHS as readonly string[]).includes(segments[1]);
    }
    return false;
  }
  
  return (DASHBOARD_APP_PATHS as readonly string[]).includes(first);
}
