/**
 * @joborc/infra-notifications-email — Email Port Adapters
 * Complies with /docs/04-backend/notifications/README.md §5.4 (ADR-NTF-002)
 */

import { EmailPort } from '@joborc/application-notifications';

export class ConsoleEmailAdapter implements EmailPort {
  public sentEmails: Array<{ to: string; subject: string; textBody: string }> = [];

  async send(params: {
    to: string;
    subject: string;
    textBody: string;
    htmlBody?: string;
    attachments?: Array<{
      filename: string;
      content: Buffer | Uint8Array;
      contentType: string;
      cid?: string;
      contentDisposition?: 'inline' | 'attachment';
    }>;
    metadata?: Record<string, unknown>;
  }): Promise<{ messageId: string }> {
    this.sentEmails.push({
      to: params.to,
      subject: params.subject,
      textBody: params.textBody,
    });
    return { messageId: `msg_${Date.now()}` };
  }
}
