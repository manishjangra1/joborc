import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE = 'joborc_session';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  const isApp = pathname === '/app' || pathname.startsWith('/app/');
  const isSelectWorkspace = pathname === '/select-workspace' || pathname.startsWith('/select-workspace/');
  const isInviteAccept =
    pathname === '/invitations/accept' || pathname.startsWith('/invitations/accept/');
  const isAuthPage =
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password' ||
    pathname === '/magic-link';

  if ((isApp || isSelectWorkspace || isInviteAccept) && !hasSession) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(login);
  }

  if (isAuthPage && hasSession) {
    return NextResponse.redirect(new URL('/select-workspace', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/app/:path*',
    '/select-workspace',
    '/select-workspace/:path*',
    '/invitations/accept',
    '/invitations/accept/:path*',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/magic-link',
  ],
};
