/**
 * @jobinn/cli — Profile & Config File Reader / Writer (JOBINN-P8-01 ADR-P8-PROFILE)
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as path from 'node:path';
import { ProjectConfigFile, UserConfigFile } from '../types/index.js';
import { getProjectConfigPath, getUserConfigPath } from './paths.js';
import { ConfigError } from '../errors/cli-error.js';

export function readUserConfig(customPath?: string): UserConfigFile {
  const filePath = customPath ?? getUserConfigPath();
  if (!existsSync(filePath)) {
    return { version: 1, currentProfile: 'default', profiles: {} };
  }
  try {
    const raw = readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('Invalid JSON format');
    }
    return {
      version: parsed.version ?? 1,
      currentProfile: parsed.currentProfile ?? 'default',
      profiles: parsed.profiles ?? {},
    };
  } catch (err: unknown) {
    throw new ConfigError(
      `Failed to parse user config file at ${filePath}`,
      err instanceof Error ? err.message : String(err)
    );
  }
}

export function writeUserConfig(config: UserConfigFile, customPath?: string): void {
  const filePath = customPath ?? getUserConfigPath();
  const dir = path.dirname(filePath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true, mode: 0o755 });
  }
  writeFileSync(filePath, JSON.stringify(config, null, 2), 'utf-8');
}

export function readProjectConfig(cwd = process.cwd()): ProjectConfigFile | null {
  const filePath = getProjectConfigPath(cwd);
  if (!existsSync(filePath)) {
    return null;
  }
  try {
    const raw = readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('Invalid JSON format in project config');
    }
    return {
      version: parsed.version ?? 1,
      projectId: parsed.projectId,
      orgId: parsed.orgId,
      baseUrl: parsed.baseUrl,
      defaultQueue: parsed.defaultQueue,
    };
  } catch (err: unknown) {
    throw new ConfigError(
      `Failed to parse project config file at ${filePath}`,
      err instanceof Error ? err.message : String(err)
    );
  }
}

export function writeProjectConfig(config: ProjectConfigFile, cwd = process.cwd()): void {
  const filePath = getProjectConfigPath(cwd);
  const dir = path.dirname(filePath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true, mode: 0o755 });
  }
  writeFileSync(filePath, JSON.stringify(config, null, 2), 'utf-8');
}
