import { AuthenticateApiKey } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';

export class ApiKeyAuthenticator {
  constructor(private readonly apiKeyVerifier: AuthenticateApiKey) { }

  async authenticate(bearerToken: string): Promise<Principal & { type: 'api_key' }> {
    return this.apiKeyVerifier.authenticate(bearerToken);
  }
}
