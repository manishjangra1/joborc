/**
 * @joborc/cli — Credentials Storage Adapter (JOBORC-P2-11 ADR-CLI-003 / JOBORC-P8-01)
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync, chmodSync } from 'node:fs';
import * as path from 'node:path';
import { Credentials, CredentialsStore } from '../types/index.js';
import { getUserCredentialsPath } from './paths.js';

export class FileCredentialsStore implements CredentialsStore {
  private readonly filePath: string;
  private inMemoryCache: Record<string, Credentials> | null = null;

  constructor(customPath?: string) {
    this.filePath = customPath ?? getUserCredentialsPath();
  }

  async get(profile: string): Promise<Credentials | null> {
    const all = await this.readAll();
    return all[profile] ?? null;
  }

  async set(profile: string, creds: Credentials): Promise<void> {
    const all = await this.readAll();
    all[profile] = creds;
    await this.writeAll(all);
  }

  async delete(profile: string): Promise<void> {
    const all = await this.readAll();
    if (all[profile]) {
      delete all[profile];
      await this.writeAll(all);
    }
  }

  async listProfiles(): Promise<string[]> {
    const all = await this.readAll();
    return Object.keys(all);
  }

  private async readAll(): Promise<Record<string, Credentials>> {
    if (this.inMemoryCache) {
      return { ...this.inMemoryCache };
    }

    try {
      if (!existsSync(this.filePath)) {
        this.inMemoryCache = {};
        return {};
      }

      const content = readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (typeof parsed === 'object' && parsed !== null) {
        this.inMemoryCache = parsed;
        return { ...parsed };
      }
      this.inMemoryCache = {};
      return {};
    } catch {
      this.inMemoryCache = {};
      return {};
    }
  }

  private async writeAll(data: Record<string, Credentials>): Promise<void> {
    const dir = path.dirname(this.filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true, mode: 0o700 });
    }

    const content = JSON.stringify(data, null, 2);
    writeFileSync(this.filePath, content, { encoding: 'utf-8', mode: 0o600 });
    try {
      chmodSync(this.filePath, 0o600);
    } catch {
      // Ignored on systems without chmod (e.g. Windows)
    }

    this.inMemoryCache = { ...data };
  }
}
