# syntax=docker/dockerfile:1
# Multi-stage Dockerfile for @joborc/dashboard per JOBORC-P9-02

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

# NEXT_PUBLIC_* are inlined at build time — pass the same values used at runtime
# so SSR and the client bundle agree (avoids nav hydration mismatches).
ARG NEXT_PUBLIC_FEATURE_SCHEDULES=true
ARG NEXT_PUBLIC_FEATURE_METRICS_EXPORTS=true
ARG NEXT_PUBLIC_FEATURE_SSE=false
ARG NEXT_PUBLIC_FEATURE_ENTERPRISE_RBAC=false
ARG NEXT_PUBLIC_FEATURE_AUDIT=false
ARG NEXT_PUBLIC_FEATURE_COMMAND_PALETTE=true
ARG NEXT_PUBLIC_FEATURE_WORKFLOWS=false
ARG NEXT_PUBLIC_FEATURE_ALERTS=false
ARG NEXT_PUBLIC_FEATURE_LOGS_EXPLORER=false
ARG NEXT_PUBLIC_FEATURE_OPERATOR_CONSOLE=false
ENV NEXT_PUBLIC_FEATURE_SCHEDULES=$NEXT_PUBLIC_FEATURE_SCHEDULES \
    NEXT_PUBLIC_FEATURE_METRICS_EXPORTS=$NEXT_PUBLIC_FEATURE_METRICS_EXPORTS \
    NEXT_PUBLIC_FEATURE_SSE=$NEXT_PUBLIC_FEATURE_SSE \
    NEXT_PUBLIC_FEATURE_ENTERPRISE_RBAC=$NEXT_PUBLIC_FEATURE_ENTERPRISE_RBAC \
    NEXT_PUBLIC_FEATURE_AUDIT=$NEXT_PUBLIC_FEATURE_AUDIT \
    NEXT_PUBLIC_FEATURE_COMMAND_PALETTE=$NEXT_PUBLIC_FEATURE_COMMAND_PALETTE \
    NEXT_PUBLIC_FEATURE_WORKFLOWS=$NEXT_PUBLIC_FEATURE_WORKFLOWS \
    NEXT_PUBLIC_FEATURE_ALERTS=$NEXT_PUBLIC_FEATURE_ALERTS \
    NEXT_PUBLIC_FEATURE_LOGS_EXPLORER=$NEXT_PUBLIC_FEATURE_LOGS_EXPLORER \
    NEXT_PUBLIC_FEATURE_OPERATOR_CONSOLE=$NEXT_PUBLIC_FEATURE_OPERATOR_CONSOLE

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @joborc/dashboard... build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Security: Non-root user (UID 10001) per JOBORC-P9-02 IMG-R02 / P1-10
RUN groupadd -g 10001 joborc && \
    useradd -u 10001 -g joborc -s /bin/false -m joborc

# Next.js standalone output
COPY --from=build --chown=joborc:joborc /app/apps/dashboard/.next/standalone ./
COPY --from=build --chown=joborc:joborc /app/apps/dashboard/.next/static ./apps/dashboard/.next/static
COPY --from=build --chown=joborc:joborc /app/apps/dashboard/public ./apps/dashboard/public

LABEL org.opencontainers.image.title="joborc-dashboard" \
      org.opencontainers.image.description="JobOrc Web UI dashboard" \
      org.opencontainers.image.source="https://github.com/joborc/joborc" \
      joborc.service="dashboard"

USER joborc
EXPOSE 3000

CMD ["node", "apps/dashboard/server.js"]
