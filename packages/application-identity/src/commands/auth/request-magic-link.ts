import { generateUuidV7 } from '@joborc/domain-identity';
import {
  UserRepository,
  MagicLinkRepository,
  EmailSender,
  Clock,
} from '../../ports/index.js';
import { MagicLinkRequestDto } from '@joborc/contracts-identity';
import { createHash, randomBytes } from 'node:crypto';

export class RequestMagicLinkCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly magicLinkRepo: MagicLinkRepository,
    private readonly emailSender: EmailSender,
    private readonly clock: Clock,
    private readonly appBaseUrl = 'http://localhost:3000',
    private readonly magicLinkTtlSeconds = 15 * 60, // 15 minutes
  ) {}

  async execute(dto: MagicLinkRequestDto): Promise<{ success: boolean }> {
    const email = dto.email.trim().toLowerCase();
    let user = await this.userRepo.findActiveByEmail(email);
    if (!user) {
      // Create user if not existing for PLG signup via magic link
      user = await this.userRepo.create({
        id: generateUuidV7(),
        email,
        passwordHash: null,
      });
    }

    const rawSecret = `jml_${randomBytes(32).toString('base64url')}`;
    const tokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const tokenId = generateUuidV7();
    const expiresAt = new Date(this.clock.now().getTime() + this.magicLinkTtlSeconds * 1000);

    await this.magicLinkRepo.create({
      id: tokenId,
      email,
      tokenHash,
      expiresAt,
    });

    const base = this.appBaseUrl.replace(/\/$/, '');
    const magicLinkUrl = `${base}/magic-link?token=${encodeURIComponent(rawSecret)}`;
    await this.emailSender.sendMagicLink(email, magicLinkUrl);

    return { success: true };
  }
}
