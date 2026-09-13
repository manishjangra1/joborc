import { generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  SessionRepository,
  TotpRepository,
  RecoveryCodeRepository,
  TotpPendingLoginStore,
  SecretsEncryptor,
  TotpEngine,
  OutboxPort,
  Clock,
} from '../../ports/index.js';
import {
  LoginResponseDto,
  TotpVerifyLoginRequestDto,
  IDENTITY_EVENT_TYPES,
} from '@joborc/contracts-identity';
import { createHash, randomBytes } from 'node:crypto';

export class VerifyTotpLoginCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly sessionRepo: SessionRepository,
    private readonly totpRepo: TotpRepository,
    private readonly recoveryCodeRepo: RecoveryCodeRepository,
    private readonly pendingStore: TotpPendingLoginStore,
    private readonly encryptor: SecretsEncryptor,
    private readonly totpEngine: TotpEngine,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock,
    private readonly sessionTtlSeconds = 30 * 24 * 60 * 60,
  ) { }

  async execute(
    dto: TotpVerifyLoginRequestDto,
    meta?: { userAgent?: string; ipInet?: string },
  ): Promise<LoginResponseDto> {
    const pendingToken = (dto.pendingToken ?? '').trim();
    const code = (dto.code ?? '').trim();
    if (!pendingToken || !code) {
      const err = new Error('Invalid TOTP challenge');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-INVALID';
      throw err;
    }

    const pendingHash = createHash('sha256').update(pendingToken).digest('hex');
    const pending = await this.pendingStore.consumeValid(pendingHash);
    if (!pending) {
      const err = new Error('TOTP challenge expired or invalid');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-PENDING-INVALID';
      throw err;
    }

    const user = await this.userRepo.findActiveById(pending.userId);
    if (!user) {
      const err = new Error('Invalid TOTP challenge');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-INVALID';
      throw err;
    }

    const record = await this.totpRepo.get(user.id);
    if (!record?.enabledAt) {
      const err = new Error('TOTP is not enabled');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-NOT-ENABLED';
      throw err;
    }

    let ok = false;
    if (/^\d{6}$/.test(code)) {
      const secret = this.encryptor.decrypt(record.secretCiphertext);
      ok = this.totpEngine.verify(secret, code);
    }
    if (!ok) {
      const codeHash = createHash('sha256').update(code).digest('hex');
      ok = await this.recoveryCodeRepo.consumeValid(user.id, codeHash);
    }
    if (!ok) {
      const err = new Error('Invalid TOTP or recovery code');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-TOTP-INVALID';
      throw err;
    }

    const rawSecret = `jsess_${randomBytes(32).toString('base64url')}`;
    const tokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const sessionId = generateUuidV7();
    const expiresAt = new Date(this.clock.now().getTime() + this.sessionTtlSeconds * 1000);

    await this.sessionRepo.create({
      id: sessionId,
      userId: user.id,
      tokenHash,
      expiresAt,
      userAgent: meta?.userAgent ?? null,
      ipInet: meta?.ipInet ?? null,
    });

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.USER_LOGIN_SUCCEEDED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: user.id,
      datacontenttype: 'application/json',
      data: { userId: user.id, sessionId, email: user.email, method: 'totp_stepup' },
      joborc: {},
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name ?? undefined,
        emailVerified: user.emailVerifiedAt != null,
      },
      sessionToken: rawSecret,
      expiresAt: expiresAt.toISOString(),
    };
  }
}
