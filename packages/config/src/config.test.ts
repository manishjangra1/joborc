import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  RELATIVE_URL_BASE,
  isBindHostname,
  isLoopbackHostname,
  isLoopbackUrl,
  parseAbsoluteHttpUrl,
  parseFeatureFlag,
  resolveApiBaseUrl,
  resolveAppBaseUrl,
  resolveBlobEndpoint,
  resolveListenHost,
  resolveListenPort,
} from './index.js';
import { operatorTokensMatch } from './operator-token.js';

describe('hosts', () => {
  it('classifies bind and loopback hostnames', () => {
    assert.equal(isBindHostname('0.0.0.0'), true);
    assert.equal(isBindHostname('[::]'), true);
    assert.equal(isLoopbackHostname('localhost'), true);
    assert.equal(isLoopbackHostname('127.0.0.1'), true);
    assert.equal(isLoopbackHostname('127.1.2.3'), true);
    assert.equal(isLoopbackHostname('[::1]'), true);
    assert.equal(isLoopbackHostname('app.example.com'), false);
    assert.equal(isLoopbackUrl('https://joborc.example/login'), false);
    assert.equal(isLoopbackUrl('http://127.0.0.1:3000/login'), true);
  });

  it('does not treat the relative-URL placeholder as a service origin', () => {
    assert.equal(new URL('/', RELATIVE_URL_BASE).hostname, 'url.invalid');
  });
});

describe('urls', () => {
  it('resolves app and API URLs from env for any environment', () => {
    const live = {
      APP_BASE_URL: 'https://joborc.eanvi.com/',
      API_BASE_URL: 'https://joborc.eanvi.com/api',
    };
    assert.equal(resolveAppBaseUrl(live), 'https://joborc.eanvi.com');
    assert.equal(resolveApiBaseUrl(live), 'https://joborc.eanvi.com/api');

    const local = {
      APP_BASE_URL: 'http://localhost:3000',
      NEXT_PUBLIC_API_URL: 'http://localhost:8080',
    };
    assert.equal(resolveAppBaseUrl(local), 'http://localhost:3000');
    assert.equal(resolveApiBaseUrl(local), 'http://localhost:8080');
  });

  it('ignores bind addresses and missing values instead of inventing hosts', () => {
    assert.equal(resolveAppBaseUrl({ APP_BASE_URL: 'https://0.0.0.0:3000' }), undefined);
    assert.equal(resolveAppBaseUrl({}), undefined);
    assert.equal(parseAbsoluteHttpUrl('https://0.0.0.0:3000'), undefined);
    assert.equal(resolveBlobEndpoint({ BLOB_ENDPOINT: 'http://minio:9000' }), 'http://minio:9000');
    assert.equal(resolveApiBaseUrl({ API_BASE_URL: 'http://api:8080' }), 'http://api:8080');
    assert.equal(resolveListenHost({ HOSTNAME: '0.0.0.0' }), '0.0.0.0');
    assert.equal(resolveListenHost({ HOSTNAME: 'macbook.local' }), undefined);
    assert.equal(resolveListenHost({}), undefined);
    assert.equal(resolveListenPort({ PORT: '8080', DASHBOARD_PORT: '3000' }, 8080), 8080);
    assert.equal(resolveListenPort({ DASHBOARD_PORT: '3000' }, 8080), 8080);
  });
});

describe('feature flags and operator tokens', () => {
  it('parses only true and false, with an explicit default', () => {
    assert.equal(parseFeatureFlag(undefined, false), false);
    assert.equal(parseFeatureFlag(undefined, true), true);
    assert.equal(parseFeatureFlag('', true), true);
    assert.equal(parseFeatureFlag('true', false), true);
    assert.equal(parseFeatureFlag('false', true), false);
    assert.equal(parseFeatureFlag('1', false), false);
    assert.equal(parseFeatureFlag('yes', true), false);
    assert.equal(parseFeatureFlag('TRUE', false), false);
  });

  it('accepts only an exact operator token', () => {
    assert.equal(operatorTokensMatch('operator-token-16+', 'operator-token-16+'), true);
    assert.equal(operatorTokensMatch('operator-token-16+', 'operator-token-16'), false);
    assert.equal(operatorTokensMatch('operator-token-16+', 'bogus-token-value'), false);
    assert.equal(operatorTokensMatch(undefined, 'operator-token-16+'), false);
    assert.equal(operatorTokensMatch('operator-token-16+', ''), false);
  });
});
