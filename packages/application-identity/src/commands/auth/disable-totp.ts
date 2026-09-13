import {
  TotpRepository,
  RecoveryCodeRepository,
  SecretsEncryptor,
  TotpEngine,
} from '../../ports/index.js';
import { TotpDisableRequestDto } from '@joborc/contracts-identity';
import { createHash } from 'node:crypto';

export class DisableTotpCommand {
  constructor(
    private readonly totpRepo: TotpRepository,
    private readonly recoveryCodeRepo: RecoveryCodeRepository,
    private readonly encryptor: SecretsEncryptor,
    private readonly totpEngine: TotpEngine,
  ) { }

  async execute(userId: string, dto: TotpDisableRequestDto): Promise<void> {
    const record = await this.totpRepo.get(userId);
    if (!record?.enabledAt) {
      const err = new Error('TOTP is not enabled');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-NOT-ENABLED';
      throw err;
    }

    const code = (dto.code ?? '').trim();
    let ok = false;

    if (/^\d{6}$/.test(code)) {
      const secret = this.encryptor.decrypt(record.secretCiphertext);
      ok = this.totpEngine.verify(secret, code);
    }

    if (!ok) {
      const codeHash = createHash('sha256').update(code).digest('hex');
      ok = await this.recoveryCodeRepo.consumeValid(userId, codeHash);
    }

    if (!ok) {
      const err = new Error('Invalid TOTP or recovery code');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-INVALID';
      throw err;
    }

    await this.totpRepo.disable(userId);
    await this.recoveryCodeRepo.deleteAll(userId);
  }
}
