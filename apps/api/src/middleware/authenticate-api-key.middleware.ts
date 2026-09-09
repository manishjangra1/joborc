import { AuthenticateApiKey } from '@jobinn/application-identity';
import { Principal } from '@jobinn/contracts-identity';

export class ApiKeyAuthenticator {
  constructor(private readonly apiKeyVerifier: AuthenticateApiKey) {}

  async authenticate(bearerToken: string): Promise<Principal & { type: 'api_key' }> {
    return this.apiKeyVerifier.authenticate(bearerToken);
  }
}
