import { generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  SessionRepository,
  MagicLinkRepository,
  OutboxPort,
  Clock,
  TotpRepository,
  TotpPendingLoginStore,
} from '../../ports/index.js';
import {
  RedeemMagicLinkRequestDto,
  LoginResponseDto,
  IDENTITY_EVENT_TYPES,
} from '@joborc/contracts-identity';
import { createHash, randomBytes } from 'node:crypto';

export class RedeemMagicLinkCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly sessionRepo: SessionRepository,
    private readonly magicLinkRepo: MagicLinkRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock,
    private readonly totpRepo?: TotpRepository,
    private readonly pendingTotpStore?: TotpPendingLoginStore,
    private readonly sessionTtlSeconds = 30 * 24 * 60 * 60,
    private readonly pendingTotpTtlSeconds = 5 * 60,
  ) { }

  async execute(dto: RedeemMagicLinkRequestDto, meta?: { userAgent?: string; ipInet?: string }): Promise<LoginResponseDto> {
    const tokenHash = createHash('sha256').update(dto.token).digest('hex');
    const consumed = await this.magicLinkRepo.consumeValid(tokenHash);
    if (!consumed) {
      const err = new Error('Invalid or expired magic link');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-INVALID-MAGIC-LINK';
      throw err;
    }

    const user = await this.userRepo.findActiveByEmail(consumed.email);
    if (!user) {
      const err = new Error('User not found');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }

    // Inbox possession proven by redeeming the emailed link — mark verified.
    let verifiedUser = user;
    if (!user.emailVerifiedAt) {
      const verifiedAt = this.clock.now();
      await this.userRepo.markEmailVerified(user.id, verifiedAt);
      verifiedUser = { ...user, emailVerifiedAt: verifiedAt };
    }

    if (this.totpRepo && this.pendingTotpStore) {
      const enabled = await this.totpRepo.isEnabled(verifiedUser.id);
      if (enabled) {
        const pendingToken = `jtotp_${randomBytes(32).toString('base64url')}`;
        const pendingHash = createHash('sha256').update(pendingToken).digest('hex');
        const pendingExpiresAt = new Date(
          this.clock.now().getTime() + this.pendingTotpTtlSeconds * 1000,
        );
        await this.pendingTotpStore.put(pendingHash, verifiedUser.id, pendingExpiresAt);
        return {
          requiresTotp: true,
          pendingToken,
          user: {
            id: verifiedUser.id,
            email: verifiedUser.email,
            name: verifiedUser.name ?? undefined,
            emailVerified: true,
          },
        };
      }
    }

    const rawSecret = `jsess_${randomBytes(32).toString('base64url')}`;
    const sessionTokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const sessionId = generateUuidV7();
    const expiresAt = new Date(this.clock.now().getTime() + this.sessionTtlSeconds * 1000);

    await this.sessionRepo.create({
      id: sessionId,
      userId: verifiedUser.id,
      tokenHash: sessionTokenHash,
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
      subject: verifiedUser.id,
      datacontenttype: 'application/json',
      data: { userId: verifiedUser.id, sessionId, email: verifiedUser.email, method: 'magic_link' },
      joborc: {},
    });

    return {
      user: {
        id: verifiedUser.id,
        email: verifiedUser.email,
        name: verifiedUser.name ?? undefined,
        emailVerified: true,
      },
      sessionToken: rawSecret,
      expiresAt: expiresAt.toISOString(),
    };
  }
}
