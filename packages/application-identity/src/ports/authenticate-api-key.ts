import { Principal } from '@jobinn/contracts-identity';

export interface AuthenticateApiKey {
  authenticate(bearerToken: string): Promise<Principal & { type: 'api_key' }>;
}
