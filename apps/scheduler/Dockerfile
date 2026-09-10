# syntax=docker/dockerfile:1
# Multi-stage Dockerfile for @jobinn/scheduler per JOBINN-P9-02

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
RUN pnpm --filter @jobinn/worker build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Security: Non-root user (UID 10001) per JOBINN-P9-02 IMG-R02 / P1-10
RUN groupadd -g 10001 jobinn && \
    useradd -u 10001 -g jobinn -s /bin/false -m jobinn

COPY --from=build --chown=jobinn:jobinn /app/package.json ./package.json
COPY --from=build --chown=jobinn:jobinn /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=build --chown=jobinn:jobinn /app/node_modules ./node_modules
COPY --from=build --chown=jobinn:jobinn /app/packages ./packages
COPY --from=build --chown=jobinn:jobinn /app/apps/worker ./apps/worker

LABEL org.opencontainers.image.title="jobinn-scheduler" \
      org.opencontainers.image.description="Jobinn Scheduler daemon (1-2 replicas with leader election)" \
      org.opencontainers.image.source="https://github.com/jobinn/jobinn" \
      jobinn.service="scheduler"

USER jobinn
EXPOSE 8080

CMD ["node", "apps/worker/dist/main.js"]
