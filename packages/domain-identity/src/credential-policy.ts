/**
 * Credential and Password policy validation
 * Cited from /docs/01-engineering/10-security-standards.md §11
 */

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

export class CredentialPolicy {
  static readonly MIN_PASSWORD_LENGTH = 8;
  static readonly MAX_PASSWORD_LENGTH = 128;

  static validatePassword(password: string): PasswordValidationResult {
    const errors: string[] = [];
    if (!password || password.length < CredentialPolicy.MIN_PASSWORD_LENGTH) {
      errors.push(`Password must be at least ${CredentialPolicy.MIN_PASSWORD_LENGTH} characters long`);
    }
    if (password && password.length > CredentialPolicy.MAX_PASSWORD_LENGTH) {
      errors.push(`Password must not exceed ${CredentialPolicy.MAX_PASSWORD_LENGTH} characters`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
