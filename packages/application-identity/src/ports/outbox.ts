import { IntegrationEventEnvelope } from '@joborc/contracts-identity';

export interface OutboxPort {
  append(event: IntegrationEventEnvelope): Promise<void>;
}
