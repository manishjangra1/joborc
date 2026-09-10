import Link from 'next/link';
import type { Metadata } from 'next';
import { pageCopy } from '@/config/copy';

export const metadata: Metadata = {
  title: pageCopy.landing.title,
  description: pageCopy.landing.description,
};

export default function LandingPage() {
  return (
    <main>
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 70% 20%, var(--jobinn-color-brand) 0%, transparent 55%), linear-gradient(165deg, var(--jobinn-color-bg) 0%, var(--jobinn-color-surface-elevated) 45%, var(--jobinn-color-bg) 100%)',
          }}
        />
        <div
          className="absolute inset-0 -z-10 opacity-[0.35]"
          style={{
            backgroundImage:
              'linear-gradient(var(--jobinn-color-border) 1px, transparent 1px), linear-gradient(90deg, var(--jobinn-color-border) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage:
              'radial-gradient(ellipse 70% 60% at 50% 40%, black 20%, transparent 75%)',
          }}
        />

        <div className="mx-auto flex min-h-[88vh] max-w-5xl flex-col justify-center px-6 pb-20 pt-28 sm:px-10">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.22em] text-fg">
            Jobinn
          </p>
          <p className="mb-6 text-sm font-medium text-fg-secondary">
            The Operating System for Asynchronous Work
          </p>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-fg sm:text-6xl">
            See every job.
            <br />
            Diagnose every{' '}
            <span className="bg-brand px-1 text-fg">failure</span>.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-fg-secondary">
            Enqueue from the SDK, watch queues and workers, inspect attempts,
            and retry failed work — without leaving the console.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="inline-flex h-11 items-center rounded-lg bg-fg px-5 text-sm font-medium text-surface hover:opacity-90"
            >
              Start free
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 items-center rounded-lg border border-border-strong bg-surface px-5 text-sm font-medium text-fg hover:bg-surface-elevated"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-surface px-6 py-20 sm:px-10">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-semibold text-fg">Built for the trust loop</h2>
          <p className="mt-2 max-w-2xl text-fg-secondary">
            Enqueue from the SDK, watch jobs land in the table, inspect attempts,
            and hit Retry when something breaks.
          </p>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {[
              {
                title: 'Observe',
                body: 'Live depth, worker presence, and throughput without leaving the app.',
              },
              {
                title: 'Diagnose',
                body: 'Attempt timelines and payload viewers for every failed job.',
              },
              {
                title: 'Recover',
                body: 'Retry maps to replay — one clear action when you are ready.',
              },
            ].map((item) => (
              <div key={item.title}>
                <h3 className="text-base font-semibold text-fg">{item.title}</h3>
                <p className="mt-2 text-sm text-fg-secondary">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
