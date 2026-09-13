import {
  SignupUserCommand,
  LoginWithPasswordCommand,
  RequestMagicLinkCommand,
  RedeemMagicLinkCommand,
  RevokeSessionCommand,
  RevokeAllSessionsCommand,
  ChangePasswordCommand,
  GetCurrentUserQuery,
  ListSessionsQuery,
  OAuthLoginCommand,
  OAuthLoginRequestDto,
  VerifyEmailCommand,
  ResendEmailVerificationCommand,
  BeginTotpEnrollCommand,
  ConfirmTotpEnrollCommand,
  DisableTotpCommand,
  VerifyTotpLoginCommand,
  RequestPasswordResetCommand,
  ResetPasswordCommand,
} from '@joborc/application-identity';
import {
  SignupRequestDto,
  SignupResponseDto,
  LoginRequestDto,
  LoginResponseDto,
  MagicLinkRequestDto,
  RedeemMagicLinkRequestDto,
  UserProfileDto,
  SessionMetaDto,
  VerifyEmailRequestDto,
  VerifyEmailResponseDto,
  TotpEnrollResponseDto,
  TotpConfirmRequestDto,
  TotpConfirmResponseDto,
  TotpDisableRequestDto,
  TotpVerifyLoginRequestDto,
  PasswordForgotRequestDto,
  PasswordForgotResponseDto,
  PasswordResetRequestDto,
  PasswordResetResponseDto,
} from '@joborc/contracts-identity';

/**
 * AuthController — Thin HTTP controller mapping /v1/auth/* requests to application use-cases.
 * Contains zero business rules (INV-04).
 * Cited from /docs/04-backend/auth/api.md.
 */
export class AuthController {
  constructor(
    private readonly signupCmd: SignupUserCommand,
    private readonly loginCmd: LoginWithPasswordCommand,
    private readonly requestMagicLinkCmd: RequestMagicLinkCommand,
    private readonly redeemMagicLinkCmd: RedeemMagicLinkCommand,
    private readonly revokeSessionCmd: RevokeSessionCommand,
    private readonly revokeAllSessionsCmd: RevokeAllSessionsCommand,
    private readonly changePasswordCmd: ChangePasswordCommand,
    private readonly meQuery: GetCurrentUserQuery,
    private readonly listSessionsQuery: ListSessionsQuery,
    private readonly oauthLoginCmd?: OAuthLoginCommand,
    private readonly verifyEmailCmd?: VerifyEmailCommand,
    private readonly resendEmailVerificationCmd?: ResendEmailVerificationCommand,
    private readonly beginTotpEnrollCmd?: BeginTotpEnrollCommand,
    private readonly confirmTotpEnrollCmd?: ConfirmTotpEnrollCommand,
    private readonly disableTotpCmd?: DisableTotpCommand,
    private readonly verifyTotpLoginCmd?: VerifyTotpLoginCommand,
    private readonly requestPasswordResetCmd?: RequestPasswordResetCommand,
    private readonly resetPasswordCmd?: ResetPasswordCommand,
  ) { }

  async signup(body: SignupRequestDto): Promise<SignupResponseDto> {
    return this.signupCmd.execute(body);
  }

  async login(body: LoginRequestDto, meta?: { userAgent?: string; ipInet?: string }): Promise<LoginResponseDto> {
    return this.loginCmd.execute(body, meta);
  }

  async oauthLogin(body: OAuthLoginRequestDto, meta?: { userAgent?: string; ipInet?: string }): Promise<LoginResponseDto> {
    if (!this.oauthLoginCmd) {
      const err = new Error('OAuth login command is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }
    return this.oauthLoginCmd.execute(body, meta);
  }

  async verifyEmail(body: VerifyEmailRequestDto): Promise<VerifyEmailResponseDto> {
    if (!this.verifyEmailCmd) {
      const err = new Error('Email verification is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }
    return this.verifyEmailCmd.execute(body);
  }

  async resendEmailVerification(userId: string): Promise<{ success: boolean; sent: boolean }> {
    if (!this.resendEmailVerificationCmd) {
      const err = new Error('Email verification is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }
    return this.resendEmailVerificationCmd.execute(userId);
  }

  async requestMagicLink(body: MagicLinkRequestDto, _baseUrl?: string): Promise<{ success: boolean }> {
    return this.requestMagicLinkCmd.execute(body);
  }

  async redeemMagicLink(body: RedeemMagicLinkRequestDto, meta?: { userAgent?: string; ipInet?: string }): Promise<LoginResponseDto> {
    return this.redeemMagicLinkCmd.execute(body, meta);
  }

  async me(userId: string): Promise<UserProfileDto> {
    return this.meQuery.execute(userId);
  }

  async listSessions(userId: string): Promise<SessionMetaDto[]> {
    return this.listSessionsQuery.execute(userId);
  }

  async revokeSession(sessionId: string, userId: string): Promise<void> {
    return this.revokeSessionCmd.execute(sessionId, userId);
  }

  async revokeAllSessions(userId: string): Promise<number> {
    return this.revokeAllSessionsCmd.execute(userId);
  }

  async changePassword(userId: string, body: { currentPassword: string; newPassword: string }): Promise<void> {
    return this.changePasswordCmd.execute(userId, body.currentPassword, body.newPassword);
  }

  async requestPasswordReset(
    body: PasswordForgotRequestDto,
    meta?: { userAgent?: string; ipInet?: string },
  ): Promise<PasswordForgotResponseDto> {
    if (!this.requestPasswordResetCmd) {
      const err = new Error('Password reset is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }
    return this.requestPasswordResetCmd.execute(body, meta);
  }

  async resetPassword(body: PasswordResetRequestDto): Promise<PasswordResetResponseDto> {
    if (!this.resetPasswordCmd) {
      const err = new Error('Password reset is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }
    const newPassword = body.newPassword ?? (body as { new_password?: string }).new_password ?? '';
    return this.resetPasswordCmd.execute({ token: body.token, newPassword });
  }

  async beginTotpEnroll(userId: string): Promise<TotpEnrollResponseDto> {
    if (!this.beginTotpEnrollCmd) {
      const err = new Error('TOTP is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }
    return this.beginTotpEnrollCmd.execute(userId);
  }

  async confirmTotpEnroll(userId: string, body: TotpConfirmRequestDto): Promise<TotpConfirmResponseDto> {
    if (!this.confirmTotpEnrollCmd) {
      const err = new Error('TOTP is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }
    return this.confirmTotpEnrollCmd.execute(userId, body);
  }

  async disableTotp(userId: string, body: TotpDisableRequestDto): Promise<void> {
    if (!this.disableTotpCmd) {
      const err = new Error('TOTP is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }
    return this.disableTotpCmd.execute(userId, body);
  }

  async verifyTotpLogin(
    body: TotpVerifyLoginRequestDto,
    meta?: { userAgent?: string; ipInet?: string },
  ): Promise<LoginResponseDto> {
    if (!this.verifyTotpLoginCmd) {
      const err = new Error('TOTP is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
      throw err;
    }
    return this.verifyTotpLoginCmd.execute(body, meta);
  }

  oauthStart(provider: string): void {
    const err = new Error(`OAuth provider '${provider}' is disabled in MVP`);
    (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
    throw err;
  }

  oauthCallback(provider: string): void {
    const err = new Error(`OAuth provider '${provider}' is disabled in MVP`);
    (err as unknown as { code: string }).code = 'JOBORC-AUTH-NOT-IMPLEMENTED';
    throw err;
  }
}
