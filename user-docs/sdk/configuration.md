# SDK configuration

How `createJobOrc` resolves options and environment variables.

## Options

```ts
import { createJobOrc, type JobOrcClientOptions } from '@joborc/sdk';

const options: JobOrcClientOptions = {
  apiKey: 'jk_...',
  projectId: '00000000-0000-0000-0000-000000000000',
  baseUrl: 'https://api.joborc.dev',
  timeoutMs: 30_000,
  maxHttpRetries: 3,
  autoIdempotencyKey: true,
  defaultQueue: 'default',
  defaultHeaders: { 'X-Acme-Env': 'prod' },
  userAgentSuffix: 'acme-api/1.2.3',
  allowInsecureHttp: false,
  fetch: globalThis.fetch,
};

const joborc = createJobOrc(options);
```

| Option | Default | Description |
|--------|---------|-------------|
| `apiKey` | `JOBORC_API_KEY` | Required. Project API key |
| `projectId` | `JOBORC_PROJECT_ID` | Required. Target project UUID |
| `baseUrl` | `JOBORC_BASE_URL` or `https://api.joborc.dev` | API origin (with or without `/v1`) |
| `timeoutMs` | `30000` | Per-request timeout |
| `maxHttpRetries` / `maxTransportRetries` | `3` | Transport retries for idempotent HTTP |
| `autoIdempotencyKey` | `true` | Auto UUID on enqueue when key omitted |
| `disableDefaultIdempotencyKey` | `false` | Force-disable auto keys |
| `defaultQueue` | `"default"` | Queue when enqueue omits `queue` |
| `defaultHeaders` | `{}` | Extra headers on every request |
| `userAgentSuffix` | — | Appended to SDK User-Agent |
| `fetch` | `globalThis.fetch` | Custom fetch (tests/proxies) |
| `allowInsecureHttp` | `false` | Allow `http://` for non-localhost (dev only) |

## Environment variables

| Variable | Used for |
|----------|----------|
| `JOBORC_API_KEY` | API key if `apiKey` omitted |
| `JOBORC_PROJECT_ID` | Project if `projectId` omitted |
| `JOBORC_BASE_URL` | Base URL if `baseUrl` omitted |

## Base URL rules

- Must be an absolute URL.
- Must not embed username/password.
- Trailing slashes and a trailing `/v1` are normalized away.
- `http://` is allowed for **localhost** only unless `allowInsecureHttp: true`.

Local example:

```ts
createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: 'http://localhost:8080',
});
```

## Fail-fast validation

Missing key or project ID throws immediately:

- `JobOrcAuthenticationError` — missing API key (`JOBORC-AUTH-MISSING_KEY`)
- `JobOrcValidationError` — missing project / bad URL / insecure HTTP

Fix config before catching these in business logic.
