import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL =
  process.env.API_BASE_URL ||
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:8080';

// Block Stripe/operator webhook ingress (`webhooks/...`). Org webhook endpoints
// live under `organizations/*/webhook-endpoints` and are intentionally allowed.
const BLOCKED_PROXY_PREFIXES = ['internal/', 'webhooks/', 'internal'];

function isBlockedProxyPath(subPath: string): boolean {
  const normalized = subPath.replace(/^\/+/, '').toLowerCase();
  return BLOCKED_PROXY_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`)
  );
}

async function handler(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const subPath = path.join('/');
  const isHttps = request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';

  // 1. Explicit logout handling to clear session cookie
  if (subPath === 'auth/logout') {
    const res = NextResponse.json({ success: true, message: 'Logged out successfully' });
    res.cookies.set('jobinn_session', '', {
      path: '/',
      expires: new Date(0),
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
    });
    return res;
  }

  // 2. OAuth is not implemented on the API yet. Do not invent credentials in the BFF.
  if (subPath.startsWith('auth/oauth/')) {
    return NextResponse.redirect(new URL('/login?error=oauth_not_implemented', request.url));
  }

  // 3. Block operator/internal surfaces from the browser BFF
  if (isBlockedProxyPath(subPath)) {
    return NextResponse.json(
      {
        type: 'https://errors.jobinn.io/JOBINN-PROXY-FORBIDDEN',
        title: 'Forbidden',
        status: 403,
        detail: 'This API path cannot be accessed through the dashboard proxy.',
      },
      { status: 403 }
    );
  }

  // 4. Default API Proxy Forwarding
  const targetPath = `/v1/${subPath}`;
  const search = request.nextUrl.search;
  const targetUrl = `${API_BASE_URL}${targetPath}${search}`;

  const headers = new Headers();

  // Forward authorization
  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    headers.set('authorization', authHeader);
  }

  // Forward only the session cookie (not arbitrary browser cookies)
  const sessionCookie = request.cookies.get('jobinn_session')?.value;
  if (sessionCookie) {
    headers.set('cookie', `jobinn_session=${sessionCookie}`);
    if (!authHeader) {
      headers.set('authorization', `Bearer ${sessionCookie}`);
    }
  }

  // Forward tenant context headers
  const orgId = request.headers.get('x-organization-id');
  if (orgId) {
    headers.set('x-organization-id', orgId);
  }

  const projId = request.headers.get('x-project-id');
  if (projId) {
    headers.set('x-project-id', projId);
  }

  const idempotencyKey = request.headers.get('idempotency-key');
  if (idempotencyKey) {
    headers.set('idempotency-key', idempotencyKey);
  }

  const contentType = request.headers.get('content-type');
  if (contentType) {
    headers.set('content-type', contentType);
  }

  let body: string | undefined = undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    try {
      body = await request.text();
    } catch {
      // no body
    }
  }

  try {
    const upstreamRes = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      cache: 'no-store',
    });

    const responseHeaders = new Headers();
    const setCookie = upstreamRes.headers.get('set-cookie');
    if (setCookie) {
      // In local development (HTTP), ensure Secure flag doesn't cause browser to drop cookie
      const adjustedCookie = isHttps
        ? setCookie
        : setCookie.replace(/;\s*Secure/gi, '');
      responseHeaders.set('set-cookie', adjustedCookie);
    }

    const responseContentType = upstreamRes.headers.get('content-type') || 'application/json';
    responseHeaders.set('content-type', responseContentType);

    const data = await upstreamRes.text();

    return new NextResponse(data, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        type: 'https://errors.jobinn.io/JOBINN-PROXY-ERROR',
        title: 'Proxy Error',
        status: 502,
        detail: error?.message || 'Failed to communicate with backend API service.',
      },
      { status: 502 }
    );
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
