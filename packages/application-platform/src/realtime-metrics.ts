/**
 * In-process counters for realtime/SSE. Follows the same lightweight style as
 * other JobOrc operational counters (not a separate metrics product).
 */
export interface RealtimeMetricsSnapshot {
  activeConnections: number;
  connectionsAccepted: number;
  connectionsRejected: number;
  eventsPublished: number;
  eventsDelivered: number;
  replayAttempts: number;
  replayMisses: number;
  gapEvents: number;
  slowClients: number;
  disconnectedClients: number;
  redisPublishFailures: number;
  redisSubscribeFailures: number;
}

export class RealtimeMetrics {
  private activeConnections = 0;
  private connectionsAccepted = 0;
  private connectionsRejected = 0;
  private eventsPublished = 0;
  private eventsDelivered = 0;
  private replayAttempts = 0;
  private replayMisses = 0;
  private gapEvents = 0;
  private slowClients = 0;
  private disconnectedClients = 0;
  private redisPublishFailures = 0;
  private redisSubscribeFailures = 0;

  connectionAccepted(): void {
    this.activeConnections += 1;
    this.connectionsAccepted += 1;
  }

  connectionRejected(): void {
    this.connectionsRejected += 1;
  }

  connectionClosed(): void {
    this.activeConnections = Math.max(0, this.activeConnections - 1);
    this.disconnectedClients += 1;
  }

  eventPublished(): void {
    this.eventsPublished += 1;
  }

  eventDelivered(): void {
    this.eventsDelivered += 1;
  }

  replayAttempt(miss: boolean): void {
    this.replayAttempts += 1;
    if (miss) this.replayMisses += 1;
  }

  gapEvent(): void {
    this.gapEvents += 1;
  }

  slowClient(): void {
    this.slowClients += 1;
  }

  redisPublishFailure(): void {
    this.redisPublishFailures += 1;
  }

  redisSubscribeFailure(): void {
    this.redisSubscribeFailures += 1;
  }

  snapshot(): RealtimeMetricsSnapshot {
    return {
      activeConnections: this.activeConnections,
      connectionsAccepted: this.connectionsAccepted,
      connectionsRejected: this.connectionsRejected,
      eventsPublished: this.eventsPublished,
      eventsDelivered: this.eventsDelivered,
      replayAttempts: this.replayAttempts,
      replayMisses: this.replayMisses,
      gapEvents: this.gapEvents,
      slowClients: this.slowClients,
      disconnectedClients: this.disconnectedClients,
      redisPublishFailures: this.redisPublishFailures,
      redisSubscribeFailures: this.redisSubscribeFailures,
    };
  }
}

export const defaultRealtimeMetrics = new RealtimeMetrics();
