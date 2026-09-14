import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  allowDemoOAuth,
  oauthClientId,
  publicUrl,
  resolvePublicOrigin,
} from './public-origin.ts';

function fakeRequest(init: { origin?: string; headers?: Record<string, string> }) {
  const origin = init.origin ?? 'http://0.0.0.0:3000';
  const headerMap = new Headers(init.headers);
  return {
    headers: headerMap,
    nextUrl: new URL('/api/proxy/auth/oauth/github', origin),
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

  it('builds OAuth callback URLs on the public origin', () => {
    const url = publicUrl(
      '/api/proxy/auth/oauth/github/callback',
      fakeRequest({ origin: 'http://0.0.0.0:3000' }),
      { APP_BASE_URL: 'https://app.example.com' },
    );
    assert.equal(url.toString(), 'https://app.example.com/api/proxy/auth/oauth/github/callback');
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
