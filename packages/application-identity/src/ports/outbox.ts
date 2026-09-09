import { IntegrationEventEnvelope } from '@jobinn/contracts-identity';

export interface OutboxPort {
  append(event: IntegrationEventEnvelope): Promise<void>;
}
