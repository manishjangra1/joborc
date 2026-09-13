/**
 * Identity EmailSender backed by SMTP (shared with notifications transport).
 * Renders branded HTML + text via @joborc/email-templates with CID app logos.
 */
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { EmailSender } from '@joborc/application-identity';
import {
  renderMagicLinkEmail,
  renderInvitationEmail,
  renderEmailVerificationEmail,
  renderPasswordResetEmail,
  type EmailLayoutContext,
  type EmailThemeId,
  type RenderedEmail,
} from '@joborc/email-templates';

export interface IdentitySmtpConfig {
  host: string;
  port: number;
  user?: string;
  password?: string;
  from: string;
  secure?: boolean;
  appBaseUrl: string;
  /** Optional forced theme; default emits light + dark via prefers-color-scheme. */
  emailTheme?: EmailThemeId;
}

export class SmtpIdentityEmailSender implements EmailSender {
  private transporter: Transporter | null = null;

  constructor(private readonly config: IdentitySmtpConfig) {}

  private layoutCtx(): EmailLayoutContext {
    return {
      appBaseUrl: this.config.appBaseUrl,
      theme: this.config.emailTheme,
    };
  }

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

  private async sendRendered(to: string, rendered: RenderedEmail): Promise<void> {
    await this.getTransporter().sendMail({
      from: this.config.from,
      to,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      attachments: rendered.attachments.map((a) => ({
        filename: a.filename,
        content: a.content,
        contentType: a.contentType,
        cid: a.cid,
        contentDisposition: a.contentDisposition ?? 'inline',
      })),
    });
  }

  async sendMagicLink(email: string, magicLinkUrl: string): Promise<void> {
    await this.sendRendered(
      email,
      renderMagicLinkEmail(this.layoutCtx(), { magicLinkUrl }),
    );
  }

  async sendInvitation(email: string, orgName: string, inviteUrl: string): Promise<void> {
    await this.sendRendered(
      email,
      renderInvitationEmail(this.layoutCtx(), { orgName, inviteUrl }),
    );
  }

  async sendEmailVerification(email: string, verifyUrl: string): Promise<void> {
    await this.sendRendered(
      email,
      renderEmailVerificationEmail(this.layoutCtx(), { verifyUrl }),
    );
  }

  async sendPasswordReset(email: string, resetUrl: string): Promise<void> {
    await this.sendRendered(
      email,
      renderPasswordResetEmail(this.layoutCtx(), { resetUrl }),
    );
  }
}
