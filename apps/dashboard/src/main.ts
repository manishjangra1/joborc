/**
 * Main boot entrypoint for apps/dashboard per JOBINN-P1-03 §9.6.
 * Serves dashboard HTTP static and operator interface.
 */
import * as http from 'node:http';

export const DASHBOARD_APP_VERSION = '0.1.0';

export async function bootstrap(env = process.env): Promise<http.Server> {
  const port = Number.parseInt(env['PORT'] ?? '3000', 10);
  const apiBaseUrl = env['API_BASE_URL'] ?? 'http://localhost:8080';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Jobinn — Background Jobs Dashboard</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #090a0f;
      --card-bg: #12141c;
      --border: #232738;
      --primary: #6366f1;
      --primary-hover: #4f46e5;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --success: #10b981;
      --warning: #f59e0b;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    header {
      background: var(--card-bg);
      border-bottom: 1px solid var(--border);
      padding: 1rem 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .logo {
      font-size: 1.25rem;
      font-weight: 700;
      color: #fff;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .badge {
      font-size: 0.75rem;
      background: #312e81;
      color: #a5b4fc;
      padding: 0.2rem 0.5rem;
      border-radius: 9999px;
      font-weight: 600;
    }
    main {
      flex: 1;
      padding: 2rem;
      max-width: 1200px;
      margin: 0 auto;
      width: 100%;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 1.5rem;
      transition: transform 0.2s ease, border-color 0.2s ease;
    }
    .card:hover {
      border-color: #3b4261;
      transform: translateY(-2px);
    }
    .card-title {
      font-size: 0.875rem;
      color: var(--text-muted);
      margin-bottom: 0.5rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .card-value {
      font-size: 2rem;
      font-weight: 700;
      color: #fff;
      font-family: 'JetBrains Mono', monospace;
    }
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.875rem;
      color: var(--success);
    }
    .dot {
      width: 8px;
      height: 8px;
      background: var(--success);
      border-radius: 50%;
      box-shadow: 0 0 8px var(--success);
    }
    .code-box {
      background: #020408;
      border: 1px solid var(--border);
      border-radius: 0.5rem;
      padding: 1rem;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.875rem;
      color: #e2e8f0;
      overflow-x: auto;
      margin-top: 1rem;
    }
  </style>
</head>
<body>
  <header>
    <div class="logo">⚡ Jobinn <span class="badge">v0.1.0 Beta</span></div>
    <div class="status-pill"><span class="dot"></span> Platform Online</div>
  </header>
  <main>
    <div class="grid">
      <div class="card">
        <div class="card-title">API Endpoint</div>
        <div class="card-value" style="font-size: 1.25rem; color: #818cf8;">${apiBaseUrl}</div>
      </div>
      <div class="card">
        <div class="card-title">Queues Active</div>
        <div class="card-value" id="queues-count">Ready</div>
      </div>
      <div class="card">
        <div class="card-title">Architecture</div>
        <div class="card-value" style="font-size: 1.25rem; color: #34d399;">Clean Arch & DDD</div>
      </div>
    </div>

    <div class="card" style="margin-top: 1.5rem;">
      <h3 style="font-size: 1.125rem; margin-bottom: 0.5rem;">Quick Start — Node SDK Enqueue</h3>
      <p style="color: var(--text-muted); font-size: 0.9rem;">
        Enqueue jobs via <code>@jobinn/sdk</code> directly from your Node.js application:
      </p>
      <div class="code-box">
import { JobinnClient } from '@jobinn/sdk';

const jobs = new JobinnClient({
  baseUrl: '${apiBaseUrl}',
  projectId: '018f0000-0000-7000-8000-000000000002',
  apiKey: 'jk_live_dev_test_key_12345'
});

// PC-01 North-Star Enqueue
await jobs.enqueue('process-video', { videoId: 'vid_123', resolution: '4K' });
      </div>
    </div>
  </main>
</body>
</html>`;

  const server = http.createServer((req, res) => {
    if (req.url === '/healthz' || req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', service: 'jobinn-dashboard' }));
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });

  if (env['NODE_ENV'] !== 'test') {
    server.listen(port, '0.0.0.0', () => {
      console.log(`[jobinn-dashboard] Dashboard UI listening on http://0.0.0.0:${port}`);
    });

    const shutdown = () => {
      console.log('[jobinn-dashboard] Shutting down dashboard server...');
      server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  }

  return server;
}

// Auto-bootstrap when executed directly
if (process.env['NODE_ENV'] !== 'test') {
  bootstrap().catch((err) => {
    console.error('[jobinn-dashboard] Fatal error during bootstrap:', err);
    process.exit(1);
  });
}
