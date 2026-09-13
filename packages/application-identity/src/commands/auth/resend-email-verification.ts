import { generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  EmailVerificationRepository,
  EmailSender,
  Clock,
} from '../../ports/index.js';
import { createHash, randomBytes } from 'node:crypto';

export interface ResendEmailVerificationResponse {
  success: boolean;
  /** True when a new email was actually sent (false if already verified). */
  sent: boolean;
}

/**
 * Authenticated resend of email verification.
 * Always returns success for already-verified users (idempotent, no email).
 */
export class ResendEmailVerificationCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly emailVerificationRepo: EmailVerificationRepository,
    private readonly emailSender: EmailSender,
    private readonly clock: Clock,
    private readonly appBaseUrl: string,
    /** Default 24h; override via JOBORC_EMAIL_VERIFICATION_TTL_SECONDS */
    private readonly ttlSeconds = 24 * 60 * 60,
  ) {}

  async execute(userId: string): Promise<ResendEmailVerificationResponse> {
    const user = await this.userRepo.findActiveById(userId);
    if (!user) {
      const err = new Error('Unauthorized');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }

    if (user.emailVerifiedAt) {
      return { success: true, sent: false };
    }

    if (!this.emailSender.sendEmailVerification) {
      const err = new Error('Email verification sender is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }

    await this.emailVerificationRepo.invalidateActiveForUser(user.id);

    const rawSecret = `jev_${randomBytes(32).toString('base64url')}`;
    const tokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const expiresAt = new Date(this.clock.now().getTime() + this.ttlSeconds * 1000);

    await this.emailVerificationRepo.create({
      id: generateUuidV7(),
      userId: user.id,
      email: user.email,
      tokenHash,
      expiresAt,
    });

    const base = this.appBaseUrl.replace(/\/$/, '');
    const verifyUrl = `${base}/verify-email?token=${encodeURIComponent(rawSecret)}`;
    await this.emailSender.sendEmailVerification(user.email, verifyUrl);

    return { success: true, sent: true };
  }
}
