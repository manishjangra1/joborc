import {
  UserRepository,
  TotpRepository,
  SecretsEncryptor,
  TotpEngine,
} from '../../ports/index.js';
import { TotpEnrollResponseDto } from '@joborc/contracts-identity';

export class BeginTotpEnrollCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly totpRepo: TotpRepository,
    private readonly encryptor: SecretsEncryptor,
    private readonly totpEngine: TotpEngine,
    private readonly issuer = 'JobOrc',
  ) { }

  async execute(userId: string): Promise<TotpEnrollResponseDto> {
    const user = await this.userRepo.findActiveById(userId);
    if (!user) {
      const err = new Error('Unauthorized');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }

    const existing = await this.totpRepo.get(userId);
    if (existing?.enabledAt) {
      const err = new Error('TOTP is already enabled');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-ALREADY-ENABLED';
      throw err;
    }

    const secret = this.totpEngine.generateSecret();
    const ciphertext = this.encryptor.encrypt(secret);
    await this.totpRepo.saveSecret(userId, ciphertext);

    return {
      secret,
      otpauthUrl: this.totpEngine.otpauthUrl(secret, user.email, this.issuer),
    };
  }
}
