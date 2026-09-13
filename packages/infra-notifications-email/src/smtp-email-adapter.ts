/**
 * @joborc/infra-notifications-email — SMTP Email Adapter (nodemailer)
 */
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { EmailPort } from '@joborc/application-notifications';

export interface SmtpConfig {
  host: string;
  port: number;
  user?: string;
  password?: string;
  from: string;
  secure?: boolean;
}

export function smtpConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): SmtpConfig | null {
  const host = env['SMTP_HOST']?.trim();
  const from = env['SMTP_FROM']?.trim();
  if (!host || !from) return null;
  const port = Number.parseInt(env['SMTP_PORT'] ?? '587', 10);
  return {
    host,
    port: Number.isNaN(port) ? 587 : port,
    user: env['SMTP_USER'] || undefined,
    password: env['SMTP_PASSWORD'] || undefined,
    from,
    secure: env['SMTP_SECURE'] === 'true' || port === 465,
  };
}

export class SmtpEmailAdapter implements EmailPort {
  private transporter: Transporter | null = null;

  constructor(private readonly config: SmtpConfig) {}

  private getTransporter(): Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure ?? false,
        auth:
          this.config.user && this.config.password
            ? { user: this.config.user, pass: this.config.password }
            : undefined,
      });
    }
    return this.transporter;
  }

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
    const info = await this.getTransporter().sendMail({
      from: this.config.from,
      to: params.to,
      subject: params.subject,
      text: params.textBody,
      html: params.htmlBody ?? params.textBody.replace(/\n/g, '<br/>'),
      attachments: params.attachments?.map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.content),
        contentType: a.contentType,
        cid: a.cid,
        contentDisposition: a.contentDisposition ?? (a.cid ? 'inline' : 'attachment'),
      })),
    });
    return { messageId: String(info.messageId ?? `smtp_${Date.now()}`) };
  }
}

export { ConsoleEmailAdapter } from './email-adapter.js';
