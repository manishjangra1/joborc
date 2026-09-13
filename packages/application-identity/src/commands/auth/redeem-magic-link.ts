import { generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  SessionRepository,
  MagicLinkRepository,
  OutboxPort,
  Clock,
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
    private readonly sessionTtlSeconds = 30 * 24 * 60 * 60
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

    const rawSecret = `jsess_${randomBytes(32).toString('base64url')}`;
    const sessionTokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const sessionId = generateUuidV7();
    const expiresAt = new Date(this.clock.now().getTime() + this.sessionTtlSeconds * 1000);

    await this.sessionRepo.create({
      id: sessionId,
      userId: user.id,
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
      subject: user.id,
      datacontenttype: 'application/json',
      data: { userId: user.id, sessionId, email: user.email, method: 'magic_link' },
      joborc: {},
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name ?? undefined,
      },
      sessionToken: rawSecret,
      expiresAt: expiresAt.toISOString(),
    };
  }
}
