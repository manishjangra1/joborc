import { Principal } from '@joborc/contracts-identity';

export interface AuthenticateApiKey {
  authenticate(bearerToken: string): Promise<Principal & { type: 'api_key' }>;
}
