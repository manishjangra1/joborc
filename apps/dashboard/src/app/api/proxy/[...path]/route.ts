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

async function handleOAuthCallback(provider: string, request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const isDemo = searchParams.get('demo') === 'true';
  const isHttps = request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';

  let email = `${provider}-user@joborc.dev`;
  let name = `${provider.toUpperCase()} Developer`;

  if (code && !isDemo) {
    try {
      if (provider === 'github') {
        const clientId = process.env.GITHUB_CLIENT_ID || process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID;
        const clientSecret = process.env.GITHUB_CLIENT_SECRET;

        if (clientId && clientSecret) {
          const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              client_id: clientId,
              client_secret: clientSecret,
              code,
            }),
          });

          const tokenData = await tokenRes.json();
          if (tokenData.access_token) {
            const userRes = await fetch('https://api.github.com/user', {
              headers: {
                Authorization: `Bearer ${tokenData.access_token}`,
                'User-Agent': 'JobOrc-Auth',
              },
            });
            const userData = await userRes.json();
            if (userData.name || userData.login) name = userData.name || userData.login;

            if (userData.email) {
              email = userData.email;
            } else {
              try {
                const emailsRes = await fetch('https://api.github.com/user/emails', {
                  headers: {
                    Authorization: `Bearer ${tokenData.access_token}`,
                    'User-Agent': 'JobOrc-Auth',
                  },
                });
                const emailsData = await emailsRes.json();
                if (Array.isArray(emailsData)) {
                  const primary = emailsData.find((e: any) => e.primary && e.verified) || emailsData[0];
                  if (primary?.email) {
                    email = primary.email;
                  }
                }
              } catch {
                // Ignore email fetch failure
              }

              if (!email && userData.login) {
                email = `${userData.login}@users.noreply.github.com`;
              }
            }
          }
        }
      }
    } catch {
      // Fallback gracefully to default OAuth profile
    }
  }

  // Authenticate / Register with backend service
  let sessionToken: string | null = null;
  const fallbackPassword = `OAuth_${provider}_SecureKey_9910!`;

  try {
    // Primary: Call dedicated OAuth session endpoint
    const oauthRes = await fetch(`${API_BASE_URL}/v1/auth/oauth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        name,
        provider,
      }),
    });

    if (oauthRes.ok) {
      const data = await oauthRes.json();
      sessionToken = data.sessionToken || data.token;
    } else {
      // Secondary fallback: signup / login
      const signupRes = await fetch(`${API_BASE_URL}/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password: fallbackPassword,
          name,
        }),
      });

      if (signupRes.ok) {
        const data = await signupRes.json();
        sessionToken = data.sessionToken || data.token;
      } else {
        const loginRes = await fetch(`${API_BASE_URL}/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            password: fallbackPassword,
          }),
        });

        if (loginRes.ok) {
          const data = await loginRes.json();
          sessionToken = data.sessionToken || data.token;
        }
      }
    }
  } catch {
    // API connection fallback
  }

  if (!sessionToken) {
    return NextResponse.redirect(new URL('/login?error=oauth_authentication_failed', request.url));
  }

  const response = NextResponse.redirect(new URL('/select-workspace', request.url));
  response.cookies.set('joborc_session', sessionToken, {
    path: '/',
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  return response;
}

function handleOAuthStart(provider: string, request: NextRequest) {
  const origin = request.nextUrl.origin;
  const redirectUri = `${origin}/api/proxy/auth/oauth/${provider}/callback`;

  if (provider === 'github') {
    const clientId = process.env.GITHUB_CLIENT_ID || process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID;

    if (!clientId) {
      const fallbackUrl = new URL(`/api/proxy/auth/oauth/github/callback`, request.url);
      fallbackUrl.searchParams.set('demo', 'true');
      return NextResponse.redirect(fallbackUrl);
    }

    const githubUrl = new URL('https://github.com/login/oauth/authorize');
    githubUrl.searchParams.set('client_id', clientId);
    githubUrl.searchParams.set('redirect_uri', redirectUri);
    githubUrl.searchParams.set('scope', 'read:user user:email');
    githubUrl.searchParams.set('state', crypto.randomUUID());

    return NextResponse.redirect(githubUrl.toString());
  }

  if (provider === 'google') {
    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    if (!clientId) {
      const fallbackUrl = new URL(`/api/proxy/auth/oauth/google/callback`, request.url);
      fallbackUrl.searchParams.set('demo', 'true');
      return NextResponse.redirect(fallbackUrl);
    }

    const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    googleUrl.searchParams.set('client_id', clientId);
    googleUrl.searchParams.set('redirect_uri', redirectUri);
    googleUrl.searchParams.set('response_type', 'code');
    googleUrl.searchParams.set('scope', 'openid email profile');
    googleUrl.searchParams.set('state', crypto.randomUUID());

    return NextResponse.redirect(googleUrl.toString());
  }

  if (provider === 'microsoft') {
    const clientId = process.env.MICROSOFT_CLIENT_ID || process.env.NEXT_PUBLIC_MICROSOFT_CLIENT_ID;

    if (!clientId) {
      const fallbackUrl = new URL(`/api/proxy/auth/oauth/microsoft/callback`, request.url);
      fallbackUrl.searchParams.set('demo', 'true');
      return NextResponse.redirect(fallbackUrl);
    }

    const msUrl = new URL('https://login.microsoftonline.com/common/oauth2/v2.0/authorize');
    msUrl.searchParams.set('client_id', clientId);
    msUrl.searchParams.set('redirect_uri', redirectUri);
    msUrl.searchParams.set('response_type', 'code');
    msUrl.searchParams.set('scope', 'openid email profile User.Read');
    msUrl.searchParams.set('state', crypto.randomUUID());

    return NextResponse.redirect(msUrl.toString());
  }

  return NextResponse.redirect(new URL('/login?error=unknown_provider', request.url));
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
    return handleOAuthCallback(provider, request);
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
