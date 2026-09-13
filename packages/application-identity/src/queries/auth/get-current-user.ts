import { UserRepository, TotpRepository } from '../../ports/index.js';
import { UserProfileDto } from '@joborc/contracts-identity';

export class GetCurrentUserQuery {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly totpRepo?: TotpRepository,
  ) { }

  async execute(userId: string): Promise<UserProfileDto> {
    const user = await this.userRepo.findActiveById(userId);
    if (!user) {
      const err = new Error(`User not found: ${userId}`);
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }

    const totpEnabled = this.totpRepo ? await this.totpRepo.isEnabled(userId) : false;

    return {
      id: user.id,
      email: user.email,
      name: user.name ?? undefined,
      emailVerified: user.emailVerifiedAt != null,
      totpEnabled,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
