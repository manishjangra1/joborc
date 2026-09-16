/**
 * @joborc/domain-notifications — SSRF Guard
 * Blocks RFC1918, link-local, cloud metadata, and loopback hosts.
 */

import { WebhookUrlInvalidError } from './errors.js';
import { isLoopbackHostname } from '@joborc/config';

export class SsrfGuard {
  private static readonly BLOCKED_HOSTNAMES = new Set([
    '169.254.169.254',
    'metadata.google.internal',
  ]);

  static validateUrl(rawUrl: string, allowHttpForTesting = false): URL {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      throw new WebhookUrlInvalidError('Malformed URL string.');
    }

    if (parsed.protocol !== 'https:' && (!allowHttpForTesting || parsed.protocol !== 'http:')) {
      throw new WebhookUrlInvalidError('Webhook URLs must use HTTPS protocol.');
    }

    const hostname = parsed.hostname.toLowerCase();

    // Check direct hostname blocklist
    if (isLoopbackHostname(hostname) || this.BLOCKED_HOSTNAMES.has(hostname)) {
      throw new WebhookUrlInvalidError(`Target host '${hostname}' is prohibited.`);
    }

    // Check IPv4 private and link-local ranges
    const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
    const match = hostname.match(ipv4Regex);
    if (match) {
      const [_, o1, o2] = match.map(Number);

      // 127.0.0.0/8 (Loopback)
      if (o1 === 127) {
        throw new WebhookUrlInvalidError('Loopback IPv4 addresses are prohibited.');
      }
      // 10.0.0.0/8 (Private)
      if (o1 === 10) {
        throw new WebhookUrlInvalidError('Private IPv4 range 10.0.0.0/8 is prohibited.');
      }
      // 172.16.0.0/12 (Private)
      if (o1 === 172 && o2 !== undefined && o2 >= 16 && o2 <= 31) {
        throw new WebhookUrlInvalidError('Private IPv4 range 172.16.0.0/12 is prohibited.');
      }
      // 192.168.0.0/16 (Private)
      if (o1 === 192 && o2 === 168) {
        throw new WebhookUrlInvalidError('Private IPv4 range 192.168.0.0/16 is prohibited.');
      }
      // 169.254.0.0/16 (Link-local & cloud metadata)
      if (o1 === 169 && o2 === 254) {
        throw new WebhookUrlInvalidError('Link-local and metadata address 169.254.0.0/16 is prohibited.');
      }
    }

    return parsed;
  }
}
