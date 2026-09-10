/**
 * @jobinn/cli — Config and Credentials File Paths (XDG / OS standard)
 */
import * as path from 'node:path';
import * as os from 'node:os';

export function getHomeDir(): string {
  return process.env.HOME || os.homedir() || '.';
}

export function getUserConfigDir(): string {
  if (process.env.JOBINN_CONFIG_DIR) {
    return process.env.JOBINN_CONFIG_DIR;
  }
  const xdgConfig = process.env.XDG_CONFIG_HOME;
  if (xdgConfig) {
    return path.join(xdgConfig, 'jobinn');
  }
  return path.join(getHomeDir(), '.config', 'jobinn');
}

export function getUserConfigPath(): string {
  return path.join(getUserConfigDir(), 'config.json');
}

export function getUserCredentialsPath(): string {
  return path.join(getUserConfigDir(), 'credentials.json');
}

export function getProjectConfigPath(cwd = process.cwd()): string {
  return path.join(cwd, '.jobinn', 'config.json');
}

export function getProjectDir(cwd = process.cwd()): string {
  return path.join(cwd, '.jobinn');
}
