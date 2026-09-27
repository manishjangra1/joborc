import type { Metadata } from 'next';
import Link from 'next/link';
import { DocsShell } from '@/features/docs/docs-shell';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { Prose } from '@/features/landing/components/public-page';
import { CodeBlock } from '@/components/ui/code-block';

export const metadata: Metadata = {
  title: 'Local setup — JobOrc Docs',
  description: 'Run JobOrc locally with Docker Compose: API, worker, dashboard, Postgres, Redis, MinIO.',
};

export default function DocsLocalSetupPage() {
  return (
    <DocsShell activeHref={PUBLIC_ROUTES.docsLocalSetup}>
      <Prose>
        <h2>Local setup</h2>
        <p>
          Run the full stack on your machine: PostgreSQL, Redis, MinIO, API (<code>:8080</code>),
          platform worker, and dashboard (<code>:3000</code>).
        </p>

        <h3>Prerequisites</h3>
        <ul>
          <li>Node.js 20+</li>
          <li>pnpm 9.15+ (repo <code>packageManager</code>)</li>
          <li>Docker + Compose v2</li>
        </ul>

        <h3>Bring up Compose</h3>
        <CodeBlock
          language="bash"
          code={`git clone <repo> JobOrc && cd JobOrc
cp .env.example .env

# From repo root (includes infra/compose/docker-compose.yml)
docker compose up -d --build

curl -sf http://localhost:8080/healthz && echo OK`}
        />

        <p>
          If you started Compose from <code>infra/compose/</code>, use that directory (or{' '}
          <code>-p compose</code>) when running <code>docker compose ps</code> — project name follows
          the folder.
        </p>

        <h3>Migrations</h3>
        <CodeBlock
          language="bash"
          code={`pnpm install
pnpm --filter @joborc/db-migrations migrate:up`}
        />

        <h3>Create credentials</h3>
        <ol>
          <li>
            Open <Link href="/signup">http://localhost:3000</Link>
          </li>
          <li>Sign up → create organization + project</li>
          <li>Create an API key</li>
          <li>
            Export <code>JOBORC_API_KEY</code>. For local API also set{' '}
            <code>JOBORC_BASE_URL=http://localhost:8080</code>
          </li>
        </ol>

        <h3>Hybrid mode</h3>
        <p>Data services in Docker; apps on the host:</p>
        <CodeBlock
          language="bash"
          code={`docker compose up -d postgres redis minio
pnpm --filter @joborc/api dev
pnpm --filter @joborc/worker dev
pnpm --filter @joborc/dashboard dev`}
        />

        <h3>Services</h3>
        <ul>
          <li>
            API — <code>http://localhost:8080</code>
          </li>
          <li>
            Dashboard — <code>http://localhost:3000</code>
          </li>
          <li>
            MinIO console — <code>http://localhost:9001</code>
          </li>
        </ul>

        <p>
          Next: <Link href="/docs/quickstart">Quickstart</Link>
        </p>
      </Prose>
    </DocsShell>
  );
}
