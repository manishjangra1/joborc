/**
 * Dashboard configuration barrel — prefer importing from specific modules.
 */
export { ROUTES } from './routes';
export { PUBLIC_ROUTES, PUBLIC_EXTERNAL, PUBLIC_SITE } from './public-routes';
export { PERMISSIONS, OWNER_ONLY_PERMISSIONS } from './permissions';
export { FEATURE_FLAGS, readFeatureFlags } from './feature-flags';
export type { FeatureFlags, FeatureFlagId } from './feature-flags';
export { TABLE_CONFIG } from './table';
export { API_PATHS, BFF_PROXY_PREFIX } from './api-paths';
export { APP_NAV, NAV_SECTIONS, isNavActive } from './navigation';
