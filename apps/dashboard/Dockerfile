# syntax=docker/dockerfile:1
# Multi-stage Dockerfile for @jobinn/dashboard per JOBINN-P9-02

FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

FROM base AS build
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json turbo.json tsconfig.json ./
COPY packages/ ./packages/
COPY apps/ ./apps/
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @jobinn/dashboard... build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Security: Non-root user (UID 10001) per JOBINN-P9-02 IMG-R02 / P1-10
RUN groupadd -g 10001 jobinn && \
    useradd -u 10001 -g jobinn -s /bin/false -m jobinn

# Next.js standalone output
COPY --from=build --chown=jobinn:jobinn /app/apps/dashboard/.next/standalone ./
COPY --from=build --chown=jobinn:jobinn /app/apps/dashboard/.next/static ./apps/dashboard/.next/static
COPY --from=build --chown=jobinn:jobinn /app/apps/dashboard/public ./apps/dashboard/public

LABEL org.opencontainers.image.title="jobinn-dashboard" \
      org.opencontainers.image.description="Jobinn Web UI dashboard" \
      org.opencontainers.image.source="https://github.com/jobinn/jobinn" \
      jobinn.service="dashboard"

USER jobinn
EXPOSE 3000

CMD ["node", "apps/dashboard/server.js"]
