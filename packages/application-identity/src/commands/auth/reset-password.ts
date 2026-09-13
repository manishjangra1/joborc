import { CredentialPolicy, generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  PasswordResetRepository,
  SessionRepository,
  PasswordHasher,
  OutboxPort,
  Clock,
} from '../../ports/index.js';
import {
  PasswordResetRequestDto,
  PasswordResetResponseDto,
  IDENTITY_EVENT_TYPES,
} from '@joborc/contracts-identity';
import { createHash } from 'node:crypto';

/**
 * Complete password reset with a single-use token.
 * Updates password, revokes all sessions (force re-login), emits password_changed.
 */
export class ResetPasswordCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly passwordResetRepo: PasswordResetRepository,
    private readonly sessionRepo: SessionRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock,
  ) {}

  async execute(dto: PasswordResetRequestDto): Promise<PasswordResetResponseDto> {
    const token = (dto.token ?? '').trim();
    const newPassword = dto.newPassword ?? '';

    if (!token) {
      const err = new Error('Invalid or expired password reset token');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-PASSWORD-RESET-INVALID';
      throw err;
    }

    const policy = CredentialPolicy.validatePassword(newPassword);
    if (!policy.valid) {
      const err = new Error(policy.errors.join(', '));
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-PASSWORD-POLICY-VIOLATION';
      throw err;
    }

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const record = await this.passwordResetRepo.consumeValid(tokenHash);
    if (!record) {
      const err = new Error('Invalid or expired password reset token');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-PASSWORD-RESET-INVALID';
      throw err;
    }

    const user = await this.userRepo.findActiveById(record.userId);
    if (!user) {
      const err = new Error('Invalid or expired password reset token');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-PASSWORD-RESET-INVALID';
      throw err;
    }

    const newHash = await this.passwordHasher.hash(newPassword);
    await this.userRepo.updatePasswordHash(user.id, newHash);

    const revoked = await this.sessionRepo.revokeAllForUser(user.id);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.PASSWORD_CHANGED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: user.id,
      datacontenttype: 'application/json',
      data: {
        userId: user.id,
        email: user.email,
        sessionsRevoked: revoked,
        reason: 'password_reset',
      },
      joborc: {},
    });

    return { success: true };
  }
}
