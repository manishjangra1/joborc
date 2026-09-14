import { NextRequest, NextResponse } from 'next/server';
import { publicUrl } from '@/lib/public-origin';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  return NextResponse.redirect(publicUrl(`/api/proxy/auth/oauth/${provider}`, request));
}
