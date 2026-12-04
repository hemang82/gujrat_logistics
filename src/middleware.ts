import { getToken } from 'next-auth/jwt';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isPublicMarketingPath } from '@/lib/redirects';
import { DASHBOARD_APP_PATHS, getDashboardUrl } from '@/lib/roleRoutes';

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // 1. Static & API exclusions are handled by config.matcher, but double check
  if (pathname.startsWith('/api') || pathname.startsWith('/_next')) {
    return NextResponse.next();
  }

  // 2. Identify the route category
  const isAuthPage = pathname.startsWith('/admin/login');
  const isHomePage = pathname === '/';
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isLogisticRoute = pathname === '/logistic' || pathname.startsWith('/logistic/');
  const isBranchPrefixRoute = pathname === '/branch' || pathname.startsWith('/branch/');

  const segments = pathname.split('/').filter(Boolean);
  const firstSegment = segments[0] || '';
  const isDirectAppRoute = (DASHBOARD_APP_PATHS as readonly string[]).includes(firstSegment);

  // 3. Authenticated session check for any dashboard / admin / logistic / branch route
  const requiresAuthCheck = isHomePage || isAuthPage || isAdminRoute || isLogisticRoute || isBranchPrefixRoute || isDirectAppRoute;

  if (requiresAuthCheck) {
    const token = await getToken({
      req,
      secret: process.env.NEXTAUTH_SECRET || 'default_secret_for_development_only',
    });
    const isAuth = !!token;
    const role = (token as any)?.role as string | undefined;
    const isBranch = role === 'branch' || role === 'branch_user';
    const isLogistic = role === 'logistic';
    const isSuperAdmin = role === 'superadmin' || (!isBranch && !isLogistic && isAuth);

    // 3a. Home Page Handling: If logged in, redirect to role-specific dashboard
    if (isHomePage && isAuth) {
      const targetDashboard = getDashboardUrl(role);
      return NextResponse.redirect(new URL(targetDashboard, req.url));
    }

    // 3b. Auth Page (/admin/login): If already logged in, redirect to role-specific dashboard
    if (isAuthPage) {
      if (isAuth) {
        const targetDashboard = getDashboardUrl(role);
        return NextResponse.redirect(new URL(targetDashboard, req.url));
      }
      return NextResponse.next();
    }

    // 3c. Unauthenticated protection: If not logged in and accessing protected routes
    if (!isAuth && (isAdminRoute || isLogisticRoute || isBranchPrefixRoute || isDirectAppRoute)) {
      let from = pathname;
      if (search) from += search;
      return NextResponse.redirect(
        new URL(`/admin/login?from=${encodeURIComponent(from)}`, req.url)
      );
    }

    // 3d. LOGISTIC ROUTES (/logistic/:path*)
    if (isLogisticRoute) {
      // If a branch user tries to access /logistic/*, redirect them to their branch dashboard
      if (isBranch) {
        return NextResponse.redirect(new URL(getDashboardUrl(role), req.url));
      }
      // Strip /logistic and rewrite to /admin
      const subPath = pathname.slice('/logistic'.length) || '/dashboard';
      const internalTarget = `/admin${subPath}${search}`;
      return NextResponse.rewrite(new URL(internalTarget, req.url));
    }

    // 3e. BRANCH PREFIX ROUTES (/branch/:path*)
    if (isBranchPrefixRoute) {
      // Strip /branch and rewrite to /admin
      const subPath = pathname.slice('/branch'.length) || '/dashboard';
      const internalTarget = `/admin${subPath}${search}`;
      return NextResponse.rewrite(new URL(internalTarget, req.url));
    }

    // 3f. DIRECT APP ROUTES (/dashboard, /bookings, /challans, /delivery, etc.)
    if (isDirectAppRoute) {
      // If logistic user accesses /dashboard or /bookings, redirect to /logistic/dashboard or /logistic/bookings
      if (isLogistic) {
        return NextResponse.redirect(new URL(`/logistic${pathname}${search}`, req.url));
      }
      // If superadmin accesses direct /dashboard or /bookings, redirect to /admin/dashboard or /admin/bookings
      if (isSuperAdmin) {
        return NextResponse.redirect(new URL(`/admin${pathname}${search}`, req.url));
      }
      // For branch users: rewrite directly to /admin/:path
      const internalTarget = `/admin${pathname}${search}`;
      return NextResponse.rewrite(new URL(internalTarget, req.url));
    }

    // 3g. ADMIN ROUTES (/admin/:path*)
    if (isAdminRoute) {
      const subPath = pathname.slice('/admin'.length);
      const isSubAppRoute = segments.length > 1 && (DASHBOARD_APP_PATHS as readonly string[]).includes(segments[1]);

      // If branch user accesses /admin/dashboard or /admin/bookings, redirect to clean URL /dashboard or /bookings
      if (isBranch && isSubAppRoute) {
        return NextResponse.redirect(new URL(`${subPath}${search}`, req.url));
      }

      // If logistic user accesses /admin/dashboard, redirect to /logistic/dashboard
      if (isLogistic && isSubAppRoute) {
        return NextResponse.redirect(new URL(`/logistic${subPath}${search}`, req.url));
      }

      // Allow superadmin through
      return NextResponse.next();
    }

    return NextResponse.next();
  }

  // 4. Enforce trailing slashes ONLY on public marketing pages (not /api, /admin, /track, /login, static files)
  if (isPublicMarketingPath(pathname) && !pathname.endsWith('/')) {
    const target = `${req.nextUrl.origin}${pathname}/${search}`;
    return NextResponse.redirect(target, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|xml|txt|css|js|map)$).*)',
  ],
};
