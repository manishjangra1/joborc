import { CredentialPolicy } from '@joborc/domain-identity';
import { UserRepository, PasswordHasher } from '../../ports/index.js';

export class ChangePasswordCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly passwordHasher: PasswordHasher
  ) { }

  async execute(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.userRepo.findActiveById(userId);
    if (!user || !user.passwordHash) {
      const err = new Error('User not found or has no password configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-INVALID-CREDENTIALS';
      throw err;
    }

    const valid = await this.passwordHasher.verify(currentPassword, user.passwordHash);
    if (!valid) {
      const err = new Error('Invalid current password');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-INVALID-CREDENTIALS';
      throw err;
    }

    const val = CredentialPolicy.validatePassword(newPassword);
    if (!val.valid) {
      const err = new Error(val.errors.join(', '));
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-PASSWORD-POLICY-VIOLATION';
      throw err;
    }

    const newHash = await this.passwordHasher.hash(newPassword);
    await this.userRepo.updatePasswordHash(userId, newHash);
  }
}
