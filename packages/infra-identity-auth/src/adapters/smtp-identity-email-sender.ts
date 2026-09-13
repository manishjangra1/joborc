/**
 * Identity EmailSender backed by SMTP (shared with notifications transport).
 */
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { EmailSender } from '@joborc/application-identity';

export interface IdentitySmtpConfig {
  host: string;
  port: number;
  user?: string;
  password?: string;
  from: string;
  secure?: boolean;
  appBaseUrl: string;
}

export class SmtpIdentityEmailSender implements EmailSender {
  private transporter: Transporter | null = null;

  constructor(private readonly config: IdentitySmtpConfig) {}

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

  private async send(to: string, subject: string, textBody: string): Promise<void> {
    await this.getTransporter().sendMail({
      from: this.config.from,
      to,
      subject,
      text: textBody,
      html: textBody.replace(/\n/g, '<br/>'),
    });
  }

  async sendMagicLink(email: string, magicLinkUrl: string): Promise<void> {
    await this.send(
      email,
      'Your JobOrc sign-in link',
      `Sign in to JobOrc:\n\n${magicLinkUrl}\n\nThis link expires soon. If you did not request it, ignore this email.`,
    );
  }

  async sendInvitation(email: string, orgName: string, inviteUrl: string): Promise<void> {
    await this.send(
      email,
      `You're invited to ${orgName} on JobOrc`,
      `You've been invited to join ${orgName} on JobOrc.\n\nAccept the invitation:\n${inviteUrl}\n`,
    );
  }

  async sendEmailVerification(email: string, verifyUrl: string): Promise<void> {
    await this.send(
      email,
      'Verify your JobOrc email',
      `Welcome to JobOrc.\n\nVerify your email address:\n${verifyUrl}\n\nIf you did not create an account, ignore this email.`,
    );
  }

  async sendPasswordReset(email: string, resetUrl: string): Promise<void> {
    await this.send(
      email,
      'Reset your JobOrc password',
      `We received a request to reset your JobOrc password.\n\nReset your password:\n${resetUrl}\n\nThis link expires soon and can be used only once. If you did not request a reset, you can ignore this email — your password will stay the same.`,
    );
  }
}
