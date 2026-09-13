import { User, CredentialPolicy, generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  SessionRepository,
  PasswordHasher,
  OutboxPort,
  Clock,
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
    private readonly sessionTtlSeconds = 30 * 24 * 60 * 60 // 30 days
  ) { }

  async execute(dto: SignupRequestDto, options?: { createSession?: boolean }): Promise<SignupResponseDto> {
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

    // No auto-created organization or project — operators create them explicitly.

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
      },
      sessionToken: rawSecret,
    };
  }
}
