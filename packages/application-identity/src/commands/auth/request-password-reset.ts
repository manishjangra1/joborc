import { generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  PasswordResetRepository,
  EmailSender,
  Clock,
} from '../../ports/index.js';
import { PasswordForgotRequestDto } from '@joborc/contracts-identity';
import { createHash, randomBytes } from 'node:crypto';

/**
 * Request password reset — always returns success (no account enumeration).
 * Emails a single-use link only when an active user with a password hash exists.
 */
export class RequestPasswordResetCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly passwordResetRepo: PasswordResetRepository,
    private readonly emailSender: EmailSender,
    private readonly clock: Clock,
    private readonly appBaseUrl: string,
    /** Default 30 minutes; override via JOBORC_PASSWORD_RESET_TTL_SECONDS */
    private readonly ttlSeconds = 30 * 60,
  ) {}

  async execute(
    dto: PasswordForgotRequestDto,
    meta?: { userAgent?: string; ipInet?: string },
  ): Promise<{ success: boolean }> {
    const email = (dto.email ?? '').trim().toLowerCase();
    if (!email) {
      return { success: true };
    }

    const user = await this.userRepo.findActiveByEmail(email);
    // No leak: unknown email, OAuth-only (no password), or inactive → same response
    if (!user?.passwordHash) {
      return { success: true };
    }

    await this.passwordResetRepo.invalidateActiveForUser(user.id);

    const rawSecret = `jpr_${randomBytes(32).toString('base64url')}`;
    const tokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const expiresAt = new Date(this.clock.now().getTime() + this.ttlSeconds * 1000);

    await this.passwordResetRepo.create({
      id: generateUuidV7(),
      userId: user.id,
      email: user.email,
      tokenHash,
      expiresAt,
      requestIp: meta?.ipInet ?? null,
      userAgent: meta?.userAgent ?? null,
    });

    const base = this.appBaseUrl.replace(/\/$/, '');
    const resetUrl = `${base}/reset-password?token=${encodeURIComponent(rawSecret)}`;

    if (this.emailSender.sendPasswordReset) {
      await this.emailSender.sendPasswordReset(user.email, resetUrl);
    }

    return { success: true };
  }
}
