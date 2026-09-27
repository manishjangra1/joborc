import { NextRequest, NextResponse } from 'next/server';
import { resolveApiBaseUrl } from '@joborc/config';

const OPERATOR_COOKIE = 'joborc_operator';

/**
 * Operator proxy — forwards to API /v1/internal/* with Bearer token from httpOnly cookie.
 * NOT exposed via tenant BFF (/api/proxy); internal/ remains blocklisted there.
 */
async function proxyOperator(request: NextRequest, pathSegments: string[]) {
  const token = request.cookies.get(OPERATOR_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { title: 'Unauthorized', status: 401, detail: 'Operator session required' },
      { status: 401 },
    );
  }

  const apiBase = resolveApiBaseUrl();
  if (!apiBase) {
    return NextResponse.json(
      { title: 'Bad Gateway', status: 502, detail: 'API base URL is not configured' },
      { status: 502 },
    );
  }

  const subPath = pathSegments.join('/');
  const targetUrl = `${apiBase}/v1/internal/${subPath}${request.nextUrl.search}`;

  const headers = new Headers();
  headers.set('authorization', `Bearer ${token}`);
  const contentType = request.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);

  const init: RequestInit = {
    method: request.method,
    headers,
    cache: 'no-store',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.text();
  }

  const upstream = await fetch(targetUrl, init);
  const body = await upstream.text();
  return new NextResponse(body, {
    status: upstream.status,
    headers: {
      'content-type': upstream.headers.get('content-type') ?? 'application/json',
    },
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const { path = [] } = await context.params;
  return proxyOperator(request, path);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const { path = [] } = await context.params;
  return proxyOperator(request, path);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const { path = [] } = await context.params;
  return proxyOperator(request, path);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const { path = [] } = await context.params;
  return proxyOperator(request, path);
}
