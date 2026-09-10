/**
 * FlakeQuarantineValidator — verifies flake quarantine manifest compliance (≤48h SLA & security rules)
 * Strictly per /docs/09-testing/12-flake-policy-quality-gates.md (FQ-R01, FQ-R02, FQ-R04) and P1-11
 */

export interface QuarantinedTestEntry {
  testFile: string;
  testName: string;
  issueUrl: string;
  owner: string;
  quarantinedAt: string; // ISO 8601 string
  isSecurityOrTenancy?: boolean;
  securityExceptionApprovedBy?: string | null;
}

export interface QuarantineManifest {
  version: string;
  quarantinedTests: QuarantinedTestEntry[];
}

export interface QuarantineValidationResult {
  valid: boolean;
  expiredCount: number;
  unauthorizedSecurityCount: number;
  errors: string[];
}

export class FlakeQuarantineValidator {
  public static readonly MAX_QUARANTINE_HOURS = 48;
  public static readonly MAX_QUARANTINE_MS = 48 * 60 * 60 * 1000;

  /**
   * Validate a quarantine manifest against the 48h SLA and security quarantine rules
   */
  public static validateManifest(
    manifest: QuarantineManifest,
    now: Date = new Date()
  ): QuarantineValidationResult {
    const errors: string[] = [];
    let expiredCount = 0;
    let unauthorizedSecurityCount = 0;

    const nowMs = now.getTime();

    for (const entry of manifest.quarantinedTests) {
      if (!entry.testFile || !entry.testName) {
        errors.push(`Invalid entry: missing testFile or testName`);
        continue;
      }
      if (!entry.issueUrl || !entry.issueUrl.startsWith('http')) {
        errors.push(`[${entry.testName}] Missing or invalid GitHub issue URL '${entry.issueUrl}' (FQ-R02 requires linked issue)`);
      }
      if (!entry.owner || !entry.owner.startsWith('@')) {
        errors.push(`[${entry.testName}] Missing or invalid owner '${entry.owner}' (FQ-R02 requires assigned owner handle)`);
      }

      const quarantinedMs = Date.parse(entry.quarantinedAt);
      if (Number.isNaN(quarantinedMs)) {
        errors.push(`[${entry.testName}] Invalid quarantinedAt timestamp: '${entry.quarantinedAt}'`);
        continue;
      }

      const ageMs = nowMs - quarantinedMs;
      const ageHours = (ageMs / (1000 * 60 * 60)).toFixed(1);

      if (ageMs > this.MAX_QUARANTINE_MS) {
        expiredCount += 1;
        errors.push(
          `[${entry.testName}] EXPIRED: Quarantined for ${ageHours}h (exceeds ${this.MAX_QUARANTINE_HOURS}h SLA per FQ-R02). Must be resolved or removed.`
        );
      }

      if (entry.isSecurityOrTenancy) {
        if (!entry.securityExceptionApprovedBy) {
          unauthorizedSecurityCount += 1;
          errors.push(
            `[${entry.testName}] SECURITY/TENANCY VIOLATION: Tenancy and security tests cannot be quarantined without Staff Security approval (FQ-R04).`
          );
        }
      }
    }

    return {
      valid: errors.length === 0,
      expiredCount,
      unauthorizedSecurityCount,
      errors,
    };
  }
}
