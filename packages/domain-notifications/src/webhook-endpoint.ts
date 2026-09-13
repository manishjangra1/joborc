/**
 * @joborc/domain-notifications — Webhook Endpoint Aggregate
 */

import { generateUuidV7 } from './uuid.js';
import { randomBytes } from 'node:crypto';
import { SsrfGuard } from './ssrf-guard.js';

export interface WebhookEndpointProps {
  id?: string;
  organizationId: string;
  projectId?: string | null;
  url: string;
  description?: string | null;
  status?: 'enabled' | 'disabled';
  eventFilters?: string[];
  secretCiphertext: string;
  secretLast4: string;
  graceSecretCiphertext?: string | null;
  graceSecretLast4?: string | null;
  graceExpiresAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export class WebhookEndpoint {
  public readonly id: string;
  public readonly organizationId: string;
  public projectId: string | null;
  public url: string;
  public description: string | null;
  public status: 'enabled' | 'disabled';
  public eventFilters: string[];
  public secretCiphertext: string;
  public secretLast4: string;
  public graceSecretCiphertext: string | null;
  public graceSecretLast4: string | null;
  public graceExpiresAt: Date | null;
  public readonly createdAt: Date;
  public updatedAt: Date;

  constructor(props: WebhookEndpointProps) {
    this.id = props.id ?? generateUuidV7();
    this.organizationId = props.organizationId;
    this.projectId = props.projectId ?? null;
    this.url = props.url;
    this.description = props.description ?? null;
    this.status = props.status ?? 'enabled';
    this.eventFilters = props.eventFilters ?? [];
    this.secretCiphertext = props.secretCiphertext;
    this.secretLast4 = props.secretLast4;
    this.graceSecretCiphertext = props.graceSecretCiphertext ?? null;
    this.graceSecretLast4 = props.graceSecretLast4 ?? null;
    this.graceExpiresAt = props.graceExpiresAt ?? null;
    this.createdAt = props.createdAt ?? new Date();
    this.updatedAt = props.updatedAt ?? new Date();
  }

  static generateSecret(): { rawSecret: string; last4: string } {
    const rawSecret = `whsec_${randomBytes(24).toString('hex')}`;
    const last4 = rawSecret.slice(-4);
    return { rawSecret, last4 };
  }

  static create(
    organizationId: string,
    url: string,
    secretCiphertext: string,
    secretLast4: string,
    options: {
      projectId?: string | null;
      description?: string | null;
      eventFilters?: string[];
      allowHttpForTesting?: boolean;
    } = {}
  ): WebhookEndpoint {
    SsrfGuard.validateUrl(url, options.allowHttpForTesting);

    return new WebhookEndpoint({
      organizationId,
      projectId: options.projectId ?? null,
      url,
      description: options.description ?? null,
      status: 'enabled',
      eventFilters: options.eventFilters ?? [],
      secretCiphertext,
      secretLast4,
    });
  }

  update(params: {
    url?: string;
    description?: string;
    status?: 'enabled' | 'disabled';
    eventFilters?: string[];
    allowHttpForTesting?: boolean;
  }): void {
    if (params.url) {
      SsrfGuard.validateUrl(params.url, params.allowHttpForTesting);
      this.url = params.url;
    }
    if (params.description !== undefined) {
      this.description = params.description;
    }
    if (params.status !== undefined) {
      this.status = params.status;
    }
    if (params.eventFilters !== undefined) {
      this.eventFilters = params.eventFilters;
    }
    this.updatedAt = new Date();
  }

  rotateSecret(
    newSecretCiphertext: string,
    newSecretLast4: string,
    gracePeriodHours = 24
  ): { graceExpiresAt: Date } {
    const graceExpiresAt = new Date();
    graceExpiresAt.setHours(graceExpiresAt.getHours() + gracePeriodHours);

    this.graceSecretCiphertext = this.secretCiphertext;
    this.graceSecretLast4 = this.secretLast4;
    this.graceExpiresAt = graceExpiresAt;

    this.secretCiphertext = newSecretCiphertext;
    this.secretLast4 = newSecretLast4;
    this.updatedAt = new Date();

    return { graceExpiresAt };
  }

  matchesEvent(eventType: string, projectId?: string | null): boolean {
    if (this.status !== 'enabled') return false;

    // Check project filter
    if (this.projectId !== null && projectId !== undefined && projectId !== null) {
      if (this.projectId !== projectId) return false;
    }

    // Check event filter
    if (this.eventFilters.length === 0 || this.eventFilters.includes('*')) return true;
    return this.eventFilters.some((filter) => {
      if (filter === eventType) return true;
      if (filter.endsWith('.*')) {
        const prefix = filter.slice(0, -2);
        return eventType.startsWith(prefix + '.');
      }
      if (filter.endsWith('*')) {
        const prefix = filter.slice(0, -1);
        return eventType.startsWith(prefix);
      }
      return false;
    });
  }
}
