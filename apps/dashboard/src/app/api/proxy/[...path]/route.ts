import { NextRequest, NextResponse } from 'next/server';
import { resolveApiBaseUrl } from '@joborc/config';
import {
  allowDemoOAuth,
  attachOAuthOriginCookie,
  isPublicHttps,
  oauthClientId,
  oauthPublicUrl,
} from '@/lib/public-origin';
import { processOAuthCallback } from '@/lib/oauth-handler';
import { isBlockedProxyPath } from '@/lib/bff-blocklist';

function missingOAuthClientRedirect(provider: string, request: NextRequest) {
  if (!allowDemoOAuth()) {
    return NextResponse.redirect(oauthPublicUrl('/login?error=oauth_not_configured', request));
  }

  const fallbackUrl = oauthPublicUrl(`/api/proxy/auth/oauth/${provider}/callback`, request);
  fallbackUrl.searchParams.set('demo', 'true');
  return NextResponse.redirect(fallbackUrl);
}

function oauthAuthorizeRedirect(authorizeUrl: URL, request: NextRequest) {
  const response = NextResponse.redirect(authorizeUrl.toString());
  attachOAuthOriginCookie(response, oauthPublicUrl('/', request).origin);
  return response;
}

function handleOAuthStart(provider: string, request: NextRequest) {
  const redirectUri = oauthPublicUrl(`/api/proxy/auth/oauth/${provider}/callback`, request).toString();

  if (provider === 'github') {
    const clientId = oauthClientId('github');

    if (!clientId) {
      return missingOAuthClientRedirect('github', request);
    }

    const githubUrl = new URL('https://github.com/login/oauth/authorize');
    githubUrl.searchParams.set('client_id', clientId);
    githubUrl.searchParams.set('redirect_uri', redirectUri);
    githubUrl.searchParams.set('scope', 'read:user user:email');
    githubUrl.searchParams.set('state', crypto.randomUUID());

    return oauthAuthorizeRedirect(githubUrl, request);
  }

  if (provider === 'google') {
    const clientId = oauthClientId('google');

    if (!clientId) {
      return missingOAuthClientRedirect('google', request);
    }

    const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    googleUrl.searchParams.set('client_id', clientId);
    googleUrl.searchParams.set('redirect_uri', redirectUri);
    googleUrl.searchParams.set('response_type', 'code');
    googleUrl.searchParams.set('scope', 'openid email profile');
    googleUrl.searchParams.set('state', crypto.randomUUID());

    return oauthAuthorizeRedirect(googleUrl, request);
  }

  if (provider === 'microsoft') {
    const clientId = oauthClientId('microsoft');

    if (!clientId) {
      return missingOAuthClientRedirect('microsoft', request);
    }

    const msUrl = new URL('https://login.microsoftonline.com/common/oauth2/v2.0/authorize');
    msUrl.searchParams.set('client_id', clientId);
    msUrl.searchParams.set('redirect_uri', redirectUri);
    msUrl.searchParams.set('response_type', 'code');
    msUrl.searchParams.set('scope', 'openid email profile User.Read');
    msUrl.searchParams.set('state', crypto.randomUUID());

    return oauthAuthorizeRedirect(msUrl, request);
  }

  return NextResponse.redirect(oauthPublicUrl('/login?error=unknown_provider', request));
}

async function handler(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const subPath = path.join('/');
  const isHttps = isPublicHttps(request);

  // 1. Explicit logout handling to clear session cookie
  if (subPath === 'auth/logout') {
    const res = NextResponse.json({ success: true, message: 'Logged out successfully' });
    res.cookies.set('joborc_session', '', {
      path: '/',
      expires: new Date(0),
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
    });
    return res;
  }

  // 2. Handle OAuth callback: /api/proxy/auth/oauth/[provider]/callback
  const oauthCallbackMatch = subPath.match(/^auth\/oauth\/([^/]+)\/callback$/);
  if (oauthCallbackMatch) {
    const provider = oauthCallbackMatch[1];
    return processOAuthCallback(provider, request);
  }

  // 3. Handle OAuth start: /api/proxy/auth/oauth/[provider]
  const oauthStartMatch = subPath.match(/^auth\/oauth\/([^/]+)$/);
  if (oauthStartMatch) {
    const provider = oauthStartMatch[1];
    return handleOAuthStart(provider, request);
  }

  // 4. Block operator/internal surfaces from the browser BFF
  if (isBlockedProxyPath(subPath)) {
    return NextResponse.json(
      {
        type: 'https://errors.joborc.io/JOBORC-PROXY-FORBIDDEN',
        title: 'Forbidden',
        status: 403,
        detail: 'This API path cannot be accessed through the dashboard proxy.',
      },
      { status: 403 }
    );
  }

  // 5. Default API Proxy Forwarding
  const apiBase = resolveApiBaseUrl();
  if (!apiBase) {
    return NextResponse.json(
      {
        type: 'https://errors.joborc.io/JOBORC-PROXY-ERROR',
        title: 'Proxy Error',
        status: 502,
        detail: 'Missing API base URL. Set API_BASE_URL, API_URL, or NEXT_PUBLIC_API_URL.',
      },
      { status: 502 }
    );
  }

  const targetPath = `/v1/${subPath}`;
  const search = request.nextUrl.search;
  const targetUrl = `${apiBase}${targetPath}${search}`;

  const headers = new Headers();

  // Forward authorization
  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    headers.set('authorization', authHeader);
  }

  // Forward only the session cookie (not arbitrary browser cookies)
  const sessionCookie = request.cookies.get('joborc_session')?.value;
  if (sessionCookie) {
    headers.set('cookie', `joborc_session=${sessionCookie}`);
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

  const queryOrgId = request.nextUrl.searchParams.get('organizationId');
  if (queryOrgId && !headers.has('x-organization-id')) {
    headers.set('x-organization-id', queryOrgId);
  }

  const queryProjectId = request.nextUrl.searchParams.get('projectId');
  if (queryProjectId && !headers.has('x-project-id')) {
    headers.set('x-project-id', queryProjectId);
  }

  const acceptHeader = request.headers.get('accept') ?? '';
  const isSsePath = subPath === 'realtime/events';
  const isSseRequest = isSsePath || acceptHeader.includes('text/event-stream');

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

    if (isSseRequest && upstreamRes.ok && upstreamRes.body) {
      const sseContentType = upstreamRes.headers.get('content-type') || 'text/event-stream';
      responseHeaders.set('content-type', sseContentType);
      responseHeaders.set('cache-control', 'no-cache, no-transform');
      responseHeaders.set('connection', 'keep-alive');
      return new NextResponse(upstreamRes.body, {
        status: upstreamRes.status,
        headers: responseHeaders,
      });
    }

    // 204/205/304 must not include a body — NextResponse("") still counts as a body
    // and throws: "Response constructor: Invalid response status code 204".
    if (upstreamRes.status === 204 || upstreamRes.status === 205 || upstreamRes.status === 304) {
      responseHeaders.delete('content-type');
      return new NextResponse(null, {
        status: upstreamRes.status,
        headers: responseHeaders,
      });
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
        type: 'https://errors.joborc.io/JOBORC-PROXY-ERROR',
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
