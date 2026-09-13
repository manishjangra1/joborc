import { Principal } from '@joborc/contracts-identity';

export interface AuthzContext {
  organizationId?: string;
  projectId?: string;
}

export interface AuthorizePort {
  authorize(principal: Principal, permission: string, context?: AuthzContext): Promise<boolean>;
  requirePermission(principal: Principal, permission: string, context?: AuthzContext): Promise<void>;
}
