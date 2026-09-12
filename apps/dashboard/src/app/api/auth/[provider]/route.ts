import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  return NextResponse.redirect(new URL(`/api/proxy/auth/oauth/${provider}`, request.url));
}
