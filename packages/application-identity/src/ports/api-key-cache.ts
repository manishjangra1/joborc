import { Principal } from '@jobinn/contracts-identity';

export interface ApiKeyCache {
  get(keyPrefixOrId: string): Promise<(Principal & { type: 'api_key' }) | null>;
  set(keyPrefixOrId: string, principal: Principal & { type: 'api_key' }, ttlSeconds: number): Promise<void>;
  delete(keyPrefixOrId: string): Promise<void>;
}
