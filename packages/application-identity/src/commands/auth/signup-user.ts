import { User, CredentialPolicy, generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  SessionRepository,
  PasswordHasher,
  OutboxPort,
  Clock,
  EmailVerificationRepository,
  EmailSender,
} from '../../ports/index.js';
import {
  SignupRequestDto,
  SignupResponseDto,
  IDENTITY_EVENT_TYPES,
  IntegrationEventEnvelope,
} from '@joborc/contracts-identity';
import { createHash, randomBytes } from 'node:crypto';

export class SignupUserCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly sessionRepo: SessionRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock,
    private readonly emailVerificationRepo?: EmailVerificationRepository,
    private readonly emailSender?: EmailSender,
    private readonly appBaseUrl = 'http://localhost:3000',
    private readonly sessionTtlSeconds = 30 * 24 * 60 * 60, // 30 days
    private readonly emailVerificationTtlSeconds = 24 * 60 * 60, // 24 hours
  ) { }

  async execute(dto: SignupRequestDto, _options?: { createSession?: boolean }): Promise<SignupResponseDto> {
    const existing = await this.userRepo.findActiveByEmail(dto.email);
    if (existing) {
      const err = new Error(`User with email ${dto.email} already exists`);
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-EMAIL-TAKEN';
      throw err;
    }

    let passwordHash: string | null = null;
    if (dto.password) {
      const val = CredentialPolicy.validatePassword(dto.password);
      if (!val.valid) {
        const err = new Error(val.errors.join(', '));
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-PASSWORD-POLICY-VIOLATION';
        throw err;
      }
      passwordHash = await this.passwordHasher.hash(dto.password);
    }

    const userId = generateUuidV7();
    const user = User.create({
      id: userId,
      email: dto.email,
      passwordHash,
      name: dto.name,
      now: this.clock.now(),
    });

    const createdUser = await this.userRepo.create({
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      name: user.name,
      emailVerifiedAt: null,
    });

    const userEvent: IntegrationEventEnvelope = {
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.USER_CREATED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: createdUser.id,
      datacontenttype: 'application/json',
      data: {
        userId: createdUser.id,
        email: createdUser.email,
        name: createdUser.name,
      },
      joborc: {},
    };
    await this.outbox.append(userEvent);

    if (this.emailVerificationRepo && this.emailSender?.sendEmailVerification) {
      const rawVerifySecret = `jev_${randomBytes(32).toString('base64url')}`;
      const verifyTokenHash = createHash('sha256').update(rawVerifySecret).digest('hex');
      const expiresAt = new Date(
        this.clock.now().getTime() + this.emailVerificationTtlSeconds * 1000,
      );

      await this.emailVerificationRepo.create({
        id: generateUuidV7(),
        userId: createdUser.id,
        email: createdUser.email,
        tokenHash: verifyTokenHash,
        expiresAt,
      });

      const base = this.appBaseUrl.replace(/\/$/, '');
      const verifyUrl = `${base}/verify-email?token=${encodeURIComponent(rawVerifySecret)}`;
      await this.emailSender.sendEmailVerification(createdUser.email, verifyUrl);
    }

    const rawSecret = `jsess_${randomBytes(32).toString('base64url')}`;
    const tokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const sessionId = generateUuidV7();
    const expiresAt = new Date(this.clock.now().getTime() + this.sessionTtlSeconds * 1000);

    await this.sessionRepo.create({
      id: sessionId,
      userId: createdUser.id,
      tokenHash,
      expiresAt,
    });

    return {
      user: {
        id: createdUser.id,
        email: createdUser.email,
        name: createdUser.name ?? undefined,
        createdAt: createdUser.createdAt.toISOString(),
        emailVerified: false,
      },
      sessionToken: rawSecret,
    };
  }
}
