import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL =
  process.env.API_BASE_URL ||
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:8080';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const isDemo = searchParams.get('demo') === 'true';
  const isHttps = request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';

  let email = `${provider}-user@joborc.dev`;
  let name = `${provider.toUpperCase()} Developer`;
  let providerSubject = `${provider}:demo`;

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
            if (userData.id != null) providerSubject = String(userData.id);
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

  let sessionToken: string | null = null;
  let pendingTotpToken: string | null = null;

  try {
    const oauthRes = await fetch(`${API_BASE_URL}/v1/auth/oauth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        name,
        provider,
        providerSubject,
      }),
    });

    if (oauthRes.ok) {
      const data = await oauthRes.json();
      if (data.requiresTotp && data.pendingToken) {
        pendingTotpToken = data.pendingToken;
      } else {
        sessionToken = data.sessionToken || data.token;
      }
    }
  } catch {
    // API connection failure
  }

  if (pendingTotpToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('pendingTotp', pendingTotpToken);
    return NextResponse.redirect(loginUrl);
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
