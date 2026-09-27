import { NextRequest, NextResponse } from 'next/server';
import { operatorTokensMatch } from '@joborc/config/operator-token';

const OPERATOR_COOKIE = 'joborc_operator';

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { token?: string };
  const token = body.token?.trim();
  if (!token) {
    return NextResponse.json({ detail: 'token is required' }, { status: 400 });
  }

  if (!operatorTokensMatch(process.env.JOBORC_OPERATOR_TOKEN, token)) {
    return NextResponse.json({ detail: 'Operator credentials required' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(OPERATOR_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: request.nextUrl.protocol === 'https:',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(OPERATOR_COOKIE, '', { path: '/', expires: new Date(0) });
  return res;
}
