/**
 * Session cookie helper — Secure flag only when TLS is expected.
 */

export function buildSessionCookie(sessionToken: string, env: Record<string, string | undefined>): string {
  const secure =
    env['COOKIE_SECURE'] === 'true' ||
    (env['COOKIE_SECURE'] !== 'false' && env['NODE_ENV'] === 'production');

  const parts = [
    `joborc_session=${sessionToken}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}
