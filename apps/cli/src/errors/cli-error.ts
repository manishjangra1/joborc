/**
 * @jobinn/cli — CLI Domain Errors (JOBINN-P8-02)
 */
import { ExitCode } from '../types/index.js';

export class CliError extends Error {
  constructor(
    message: string,
    public readonly exitCode: ExitCode = ExitCode.GENERIC,
    public readonly code?: string,
    public readonly status?: number,
    public readonly detail?: string,
    public readonly requestId?: string,
    public readonly retryAfterSec?: number
  ) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ArgvError extends CliError {
  constructor(message: string, detail?: string) {
    super(message, ExitCode.USAGE, 'JOBINN-VALIDATION-ARGV', 400, detail);
  }
}

export class ConfigError extends CliError {
  constructor(message: string, detail?: string) {
    super(message, ExitCode.CONFIG, 'JOBINN-CONFIG-ERROR', undefined, detail);
  }
}

export class AuthError extends CliError {
  constructor(message: string, detail?: string) {
    super(message, ExitCode.AUTH, 'JOBINN-AUTH-UNAUTHENTICATED', 401, detail);
  }
}

export class DeferredFeatureError extends CliError {
  constructor(featureName: string, detail?: string) {
    super(
      `Feature "${featureName}" is deferred and not available in this CLI version.`,
      ExitCode.DEFERRED,
      'JOBINN-FEATURE-DEFERRED',
      501,
      detail ?? 'See documentation for roadmap and availability.'
    );
  }
}

export class DependencyError extends CliError {
  constructor(message: string, detail?: string) {
    super(message, ExitCode.DEPENDENCY, 'JOBINN-DEPENDENCY-MISSING', undefined, detail);
  }
}

export class TimeoutError extends CliError {
  constructor(message: string, detail?: string) {
    super(message, ExitCode.TIMEOUT, 'JOBINN-TIMEOUT', 408, detail);
  }
}

export class CanceledError extends CliError {
  constructor(message = 'Command canceled by user') {
    super(message, ExitCode.CANCELED, 'JOBINN-CANCELED');
  }
}
