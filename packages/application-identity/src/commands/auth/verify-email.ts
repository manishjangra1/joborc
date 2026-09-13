import { generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  EmailVerificationRepository,
  Clock,
} from '../../ports/index.js';
import { VerifyEmailRequestDto, VerifyEmailResponseDto } from '@joborc/contracts-identity';
import { createHash } from 'node:crypto';

export class VerifyEmailCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly emailVerificationRepo: EmailVerificationRepository,
    private readonly clock: Clock,
  ) { }

  async execute(dto: VerifyEmailRequestDto): Promise<VerifyEmailResponseDto> {
    const token = (dto.token ?? '').trim();
    if (!token) {
      const err = new Error('Invalid or expired verification token');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-EMAIL-VERIFY-INVALID';
      throw err;
    }

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const record = await this.emailVerificationRepo.consumeValid(tokenHash);
    if (!record) {
      const err = new Error('Invalid or expired verification token');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-EMAIL-VERIFY-INVALID';
      throw err;
    }

    await this.userRepo.markEmailVerified(record.userId, this.clock.now());

    return {
      success: true,
      email: record.email,
    };
  }
}
