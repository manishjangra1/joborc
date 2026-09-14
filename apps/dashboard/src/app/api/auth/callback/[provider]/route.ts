import { NextRequest } from 'next/server';
import { processOAuthCallback } from '@/lib/oauth-handler';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  return processOAuthCallback(provider, request);
}

