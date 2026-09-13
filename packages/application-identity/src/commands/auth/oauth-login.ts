import { generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  SessionRepository,
  OutboxPort,
  Clock,
  OAuthIdentityRepository,
  TotpRepository,
  TotpPendingLoginStore,
} from '../../ports/index.js';
import {
  LoginResponseDto,
  IDENTITY_EVENT_TYPES,
} from '@joborc/contracts-identity';
import { createHash, randomBytes } from 'node:crypto';

export interface OAuthLoginRequestDto {
  email: string;
  name?: string;
  provider: string;
  providerSubject?: string;
  rawProfile?: Record<string, unknown>;
}

export class OAuthLoginCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly sessionRepo: SessionRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock,
    private readonly oauthIdentityRepo?: OAuthIdentityRepository,
    private readonly totpRepo?: TotpRepository,
    private readonly pendingTotpStore?: TotpPendingLoginStore,
    private readonly sessionTtlSeconds = 30 * 24 * 60 * 60, // 30 days
    private readonly pendingTotpTtlSeconds = 5 * 60, // 5 minutes
  ) { }

  async execute(
    dto: OAuthLoginRequestDto,
    meta?: { userAgent?: string; ipInet?: string }
  ): Promise<LoginResponseDto> {
    const email = dto.email.trim().toLowerCase();
    const provider = dto.provider.trim().toLowerCase();
    const providerSubject = (dto.providerSubject ?? email).trim();

    let user = null as Awaited<ReturnType<UserRepository['findActiveById']>>;

    if (this.oauthIdentityRepo) {
      const linked = await this.oauthIdentityRepo.findByProviderSubject(provider, providerSubject);
      if (linked) {
        user = await this.userRepo.findActiveById(linked.userId);
      }
    }

    if (!user) {
      user = await this.userRepo.findActiveByEmail(email);
    }

    if (!user) {
      const userId = generateUuidV7();
      user = await this.userRepo.create({
        id: userId,
        email,
        name: dto.name ?? null,
        passwordHash: null,
        emailVerifiedAt: email ? this.clock.now() : null,
      });

      await this.outbox.append({
        id: generateUuidV7(),
        type: IDENTITY_EVENT_TYPES.USER_CREATED,
        specversion: '1.0',
        source: 'joborc/identity',
        time: this.clock.now().toISOString(),
        subject: user.id,
        datacontenttype: 'application/json',
        data: {
          userId: user.id,
          email: user.email,
          name: user.name,
          provider,
        },
        joborc: {},
      });
    } else if (email && !user.emailVerifiedAt) {
      await this.userRepo.markEmailVerified(user.id, this.clock.now());
      user = { ...user, emailVerifiedAt: this.clock.now() };
    }

    if (this.oauthIdentityRepo) {
      await this.oauthIdentityRepo.upsert({
        id: generateUuidV7(),
        userId: user.id,
        provider,
        providerSubject,
        email,
        rawProfile: dto.rawProfile ?? {},
      });
    }

    if (this.totpRepo && this.pendingTotpStore) {
      const enabled = await this.totpRepo.isEnabled(user.id);
      if (enabled) {
        const pendingToken = `jtotp_${randomBytes(32).toString('base64url')}`;
        const pendingHash = createHash('sha256').update(pendingToken).digest('hex');
        const pendingExpiresAt = new Date(
          this.clock.now().getTime() + this.pendingTotpTtlSeconds * 1000,
        );
        await this.pendingTotpStore.put(pendingHash, user.id, pendingExpiresAt);
        return {
          requiresTotp: true,
          pendingToken,
          user: {
            id: user.id,
            email: user.email,
            name: user.name ?? undefined,
            emailVerified: user.emailVerifiedAt != null,
          },
        };
      }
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
      data: {
        userId: user.id,
        sessionId,
        email: user.email,
        method: `oauth_${provider}`,
      },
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
