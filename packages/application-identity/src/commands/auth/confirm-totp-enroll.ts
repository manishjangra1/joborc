import { generateUuidV7 } from '@joborc/domain-identity';
import {
  TotpRepository,
  RecoveryCodeRepository,
  SecretsEncryptor,
  TotpEngine,
  Clock,
} from '../../ports/index.js';
import { TotpConfirmRequestDto, TotpConfirmResponseDto } from '@joborc/contracts-identity';
import { createHash, randomBytes } from 'node:crypto';

const RECOVERY_CODE_COUNT = 10;

export class ConfirmTotpEnrollCommand {
  constructor(
    private readonly totpRepo: TotpRepository,
    private readonly recoveryCodeRepo: RecoveryCodeRepository,
    private readonly encryptor: SecretsEncryptor,
    private readonly totpEngine: TotpEngine,
    private readonly clock: Clock,
  ) { }

  async execute(userId: string, dto: TotpConfirmRequestDto): Promise<TotpConfirmResponseDto> {
    const record = await this.totpRepo.get(userId);
    if (!record || record.enabledAt) {
      const err = new Error('TOTP enrollment is not pending');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-NOT-PENDING';
      throw err;
    }

    const secret = this.encryptor.decrypt(record.secretCiphertext);
    const code = (dto.code ?? '').trim();
    if (!this.totpEngine.verify(secret, code)) {
      const err = new Error('Invalid TOTP code');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-INVALID';
      throw err;
    }

    await this.totpRepo.enable(userId, this.clock.now());

    const plaintextCodes: string[] = [];
    const hashedInputs = [];
    for (let i = 0; i < RECOVERY_CODE_COUNT; i++) {
      const codePlain = randomBytes(5).toString('hex');
      plaintextCodes.push(codePlain);
      hashedInputs.push({
        id: generateUuidV7(),
        userId,
        codeHash: createHash('sha256').update(codePlain).digest('hex'),
      });
    }
    await this.recoveryCodeRepo.replaceAll(userId, hashedInputs);

    return {
      enabled: true,
      recoveryCodes: plaintextCodes,
    };
  }
}
