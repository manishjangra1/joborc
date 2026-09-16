import { NextRequest, NextResponse } from 'next/server';
import {
  allowDemoOAuth,
  clearOAuthOriginCookie,
  isPublicHttps,
  oauthClientId,
  oauthClientSecret,
  oauthPublicUrl,
} from '@/lib/public-origin';

const API_BASE_URL =
  process.env.API_BASE_URL ||
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:8080';

export async function processOAuthCallback(provider: string, request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const isDemo = searchParams.get('demo') === 'true';
  const isHttps = isPublicHttps(request);

  let email = `${provider}-user@joborc.dev`;
  let name = `${provider.toUpperCase()} Developer`;
  let providerSubject = `${provider}:demo`;
  let oauthSuccess = isDemo;

  if (code && !isDemo) {
    try {
      if (provider === 'github') {
        const clientId = oauthClientId('github');
        const clientSecret = oauthClientSecret('github');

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
              redirect_uri: oauthPublicUrl(`/api/proxy/auth/oauth/github/callback`, request).toString(),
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
              oauthSuccess = true;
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
                    oauthSuccess = true;
                  }
                }
              } catch {
                // Ignore email fetch failure
              }

              if (!email && userData.login) {
                email = `${userData.login}@users.noreply.github.com`;
                oauthSuccess = true;
              }
            }
          }
        }
      } else if (provider === 'google') {
        const clientId = oauthClientId('google');
        const clientSecret = oauthClientSecret('google');
        if (clientId && clientSecret) {
          const redirectUri = oauthPublicUrl(`/api/proxy/auth/oauth/google/callback`, request).toString();
          const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: clientId,
              client_secret: clientSecret,
              code,
              grant_type: 'authorization_code',
              redirect_uri: redirectUri,
            }),
          });
          const tokenData = await tokenRes.json();
          if (tokenData.access_token) {
            const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
              headers: { Authorization: `Bearer ${tokenData.access_token}` },
            });
            const userData = await userRes.json();
            if (userData.id) providerSubject = String(userData.id);
            if (userData.name) name = userData.name;
            if (userData.email) {
              email = userData.email;
              oauthSuccess = true;
            }
          }
        }
      } else if (provider === 'microsoft') {
        const clientId = oauthClientId('microsoft');
        const clientSecret = oauthClientSecret('microsoft');
        if (clientId && clientSecret) {
          const redirectUri = oauthPublicUrl(`/api/proxy/auth/oauth/microsoft/callback`, request).toString();
          const tokenRes = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: clientId,
              client_secret: clientSecret,
              code,
              grant_type: 'authorization_code',
              redirect_uri: redirectUri,
            }),
          });
          const tokenData = await tokenRes.json();
          if (tokenData.access_token) {
            const userRes = await fetch('https://graph.microsoft.com/v1.0/me', {
              headers: { Authorization: `Bearer ${tokenData.access_token}` },
            });
            const userData = await userRes.json();
            if (userData.id) providerSubject = String(userData.id);
            if (userData.displayName) name = userData.displayName;
            if (userData.mail || userData.userPrincipalName) {
              email = userData.mail || userData.userPrincipalName;
              oauthSuccess = true;
            }
          }
        }
      }
    } catch {
      // Fallback gracefully
    }
  }

  // If real OAuth exchange was attempted but failed, do not create a fake session unless demo OAuth is permitted
  if (!isDemo && !oauthSuccess) {
    if (!allowDemoOAuth()) {
      const failed = NextResponse.redirect(oauthPublicUrl('/login?error=oauth_authentication_failed', request));
      clearOAuthOriginCookie(failed);
      return failed;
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
    const loginUrl = oauthPublicUrl('/login', request);
    loginUrl.searchParams.set('pendingTotp', pendingTotpToken);
    const totpResponse = NextResponse.redirect(loginUrl);
    clearOAuthOriginCookie(totpResponse);
    return totpResponse;
  }

  if (!sessionToken) {
    const failed = NextResponse.redirect(oauthPublicUrl('/login?error=oauth_authentication_failed', request));
    clearOAuthOriginCookie(failed);
    return failed;
  }

  const response = NextResponse.redirect(oauthPublicUrl('/select-workspace', request));
  clearOAuthOriginCookie(response);
  response.cookies.set('joborc_session', sessionToken, {
    path: '/',
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  return response;
}
