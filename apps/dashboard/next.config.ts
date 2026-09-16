import type { NextConfig } from 'next';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, '../..');
const rootEnvPath = path.join(projectRoot, '.env');

// Automatically load root .env into process.env if present
if (fs.existsSync(rootEnvPath)) {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(rootEnvPath);
  } else {
    const envContent = fs.readFileSync(rootEnvPath, 'utf8');
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...rest] = trimmed.split('=');
        const val = rest.join('=').trim();
        if (key && !process.env[key.trim()]) {
          process.env[key.trim()] = val.replace(/^["']|["']$/g, '');
        }
      }
    }
  }
}

const nextConfig: NextConfig = {
  output: 'standalone',
  devIndicators: false,
  transpilePackages: ['@joborc/tokens', '@joborc/ui'],
  // Monorepo: trace files from workspace root for Docker standalone
  outputFileTracingRoot: projectRoot,
  env: {
    // Do not inline OAuth client IDs here — next.config `env` is build-time.
    // Docker/live images would bake empty values and ignore GITHUB_CLIENT_ID at runtime.
    API_URL: process.env.API_URL || 'http://localhost:8080',
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080',
    // Paddle.js overlay — prefer NEXT_PUBLIC_*; fall back to server PADDLE_* from root .env
    NEXT_PUBLIC_PADDLE_CLIENT_TOKEN:
      process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN || process.env.PADDLE_CLIENT_TOKEN || '',
    NEXT_PUBLIC_PADDLE_ENV:
      process.env.NEXT_PUBLIC_PADDLE_ENV || process.env.PADDLE_ENV || 'sandbox',
    PADDLE_CLIENT_TOKEN: process.env.PADDLE_CLIENT_TOKEN || '',
    PADDLE_ENV: process.env.PADDLE_ENV || 'sandbox',
  },
};

export default nextConfig;
