import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE = 'jobinn_session';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  const isApp = pathname === '/app' || pathname.startsWith('/app/');
  const isSelectWorkspace = pathname === '/select-workspace' || pathname.startsWith('/select-workspace/');
  const isAuthPage = pathname === '/login' || pathname === '/signup';

  if ((isApp || isSelectWorkspace) && !hasSession) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', pathname);
    return NextResponse.redirect(login);
  }

  if (isAuthPage && hasSession) {
    return NextResponse.redirect(new URL('/select-workspace', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/app/:path*', '/select-workspace', '/select-workspace/:path*', '/login', '/signup'],
};
