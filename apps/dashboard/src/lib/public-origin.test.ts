import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  allowDemoOAuth,
  oauthClientId,
  oauthPublicUrl,
  publicUrl,
  resolveOAuthPublicOrigin,
  resolvePublicOrigin,
} from './public-origin.ts';

function fakeRequest(init: {
  origin?: string;
  path?: string;
  search?: string;
  headers?: Record<string, string>;
  cookies?: Record<string, string>;
}) {
  const origin = init.origin ?? 'http://0.0.0.0:3000';
  const headerMap = new Headers(init.headers);
  const nextUrl = new URL(`${init.path ?? '/api/proxy/auth/oauth/github'}${init.search ?? ''}`, origin);
  return {
    headers: headerMap,
    nextUrl,
    cookies: {
      get: (name: string) => {
        const value = init.cookies?.[name];
        return value ? { name, value } : undefined;
      },
    },
  } as unknown as Parameters<typeof resolvePublicOrigin>[0];
}

describe('resolvePublicOrigin', () => {
  it('prefers APP_BASE_URL over the 0.0.0.0 bind address', () => {
    const origin = resolvePublicOrigin(fakeRequest({}), {
      APP_BASE_URL: 'https://app.joborc.dev',
    });
    assert.equal(origin, 'https://app.joborc.dev');
  });

  it('ignores APP_BASE_URL when it is 0.0.0.0', () => {
    const origin = resolvePublicOrigin(
      fakeRequest({
        headers: {
          host: 'app.example.com',
          'x-forwarded-proto': 'https',
        },
      }),
      { APP_BASE_URL: 'https://0.0.0.0:3000' },
    );
    assert.equal(origin, 'https://app.example.com');
  });

  it('prefers remote host headers over default localhost APP_BASE_URL', () => {
    const origin = resolvePublicOrigin(
      fakeRequest({
        headers: {
          host: '13.232.45.67:3000',
        },
      }),
      { APP_BASE_URL: 'http://localhost:3000' },
    );
    assert.equal(origin, 'http://13.232.45.67:3000');
  });

  it('uses forwarded host/proto when APP_BASE_URL is unset', () => {
    const origin = resolvePublicOrigin(
      fakeRequest({
        origin: 'http://0.0.0.0:3000',
        headers: {
          host: '0.0.0.0:3000',
          'x-forwarded-host': 'app.example.com',
          'x-forwarded-proto': 'https',
        },
      }),
      {},
    );
    assert.equal(origin, 'https://app.example.com');
  });

  it('skips bind x-forwarded-host so the real Host is used', () => {
    const origin = resolvePublicOrigin(
      fakeRequest({
        origin: 'http://0.0.0.0:3000',
        headers: {
          host: '13.232.45.67:3000',
          'x-forwarded-host': '0.0.0.0:3000',
        },
      }),
      { APP_BASE_URL: 'http://localhost:3000' },
    );
    assert.equal(origin, 'http://13.232.45.67:3000');
  });

  it('skips localhost x-forwarded-host so the real Host is used', () => {
    const origin = resolvePublicOrigin(
      fakeRequest({
        origin: 'http://localhost:3000',
        headers: {
          host: 'joborc.eanvi.com',
          'x-forwarded-host': 'localhost:3000',
          'x-forwarded-proto': 'https',
        },
      }),
      { APP_BASE_URL: 'http://localhost:3000' },
    );
    assert.equal(origin, 'https://joborc.eanvi.com');
  });

  it('does not treat GitHub Referer as the public origin', () => {
    const origin = resolvePublicOrigin(
      fakeRequest({
        origin: 'http://localhost:3000',
        path: '/api/proxy/auth/oauth/github/callback',
        headers: {
          host: 'localhost:3000',
          referer: 'https://github.com/login/oauth/authorize',
        },
      }),
      { APP_BASE_URL: 'http://localhost:3000' },
    );
    assert.equal(origin, 'http://localhost:3000');
  });

  it('builds OAuth callback URLs on the public origin', () => {
    const url = publicUrl(
      '/api/proxy/auth/oauth/github/callback',
      fakeRequest({ origin: 'http://0.0.0.0:3000' }),
      { APP_BASE_URL: 'https://app.example.com' },
    );
    assert.equal(url.toString(), 'https://app.example.com/api/proxy/auth/oauth/github/callback');
  });
});

describe('resolveOAuthPublicOrigin', () => {
  it('uses the browser origin query param when the server only knows localhost', () => {
    const origin = resolveOAuthPublicOrigin(
      fakeRequest({
        origin: 'http://0.0.0.0:3000',
        search: '?origin=https://joborc.eanvi.com',
        headers: { host: '0.0.0.0:3000' },
      }),
      { APP_BASE_URL: 'http://localhost:3000' },
    );
    assert.equal(origin, 'https://joborc.eanvi.com');
  });

  it('uses the OAuth origin cookie on the GitHub callback', () => {
    const origin = resolveOAuthPublicOrigin(
      fakeRequest({
        origin: 'http://0.0.0.0:3000',
        path: '/api/proxy/auth/oauth/github/callback',
        headers: { host: '0.0.0.0:3000' },
        cookies: { joborc_oauth_origin: 'https://joborc.eanvi.com' },
      }),
      { APP_BASE_URL: 'http://localhost:3000' },
    );
    assert.equal(origin, 'https://joborc.eanvi.com');
  });

  it('does not let a query origin override an explicit public APP_BASE_URL', () => {
    const origin = resolveOAuthPublicOrigin(
      fakeRequest({
        search: '?origin=https://evil.example',
        headers: { host: '0.0.0.0:3000' },
      }),
      { APP_BASE_URL: 'https://app.joborc.dev' },
    );
    assert.equal(origin, 'https://app.joborc.dev');
  });

  it('keeps staging APP_BASE_URL on the GitHub callback', () => {
    const origin = resolveOAuthPublicOrigin(
      fakeRequest({
        origin: 'http://0.0.0.0:3000',
        path: '/api/proxy/auth/oauth/github/callback',
        headers: {
          host: '0.0.0.0:3000',
          referer: 'https://github.com/login/oauth/authorize',
        },
      }),
      { APP_BASE_URL: 'https://joborc.eanvi.com' },
    );
    assert.equal(origin, 'https://joborc.eanvi.com');
  });

  it('builds GitHub callback URLs from the browser origin', () => {
    const url = oauthPublicUrl(
      '/api/proxy/auth/oauth/github/callback',
      fakeRequest({
        origin: 'http://0.0.0.0:3000',
        search: '?origin=http://13.232.45.67:3000',
        headers: { host: '0.0.0.0:3000' },
      }),
      { APP_BASE_URL: 'http://localhost:3000' },
    );
    assert.equal(url.toString(), 'http://13.232.45.67:3000/api/proxy/auth/oauth/github/callback');
  });
});

describe('allowDemoOAuth', () => {
  it('is disabled in production by default', () => {
    assert.equal(allowDemoOAuth({ NODE_ENV: 'production' }), false);
    assert.equal(allowDemoOAuth({ JOBORC_ENVIRONMENT: 'staging' }), false);
  });

  it('is enabled for local development', () => {
    assert.equal(allowDemoOAuth({ NODE_ENV: 'development', JOBORC_ENVIRONMENT: 'local' }), true);
  });

  it('respects ALLOW_DEMO_OAUTH override', () => {
    assert.equal(allowDemoOAuth({ NODE_ENV: 'production', ALLOW_DEMO_OAUTH: 'true' }), true);
    assert.equal(allowDemoOAuth({ NODE_ENV: 'development', ALLOW_DEMO_OAUTH: 'false' }), false);
  });
});

describe('oauthClientId', () => {
  it('reads runtime GitHub credentials', () => {
    assert.equal(oauthClientId('github', { GITHUB_CLIENT_ID: '  iv1.abc  ' }), 'iv1.abc');
    assert.equal(oauthClientId('github', { GITHUB_CLIENT_ID: '' }), undefined);
  });
});
