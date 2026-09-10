import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/** Pass-through middleware — auth gating comes later. */
export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
