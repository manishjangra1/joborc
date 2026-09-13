/**
 * @joborc/testing — Shared test builders, mock ports, determinism utilities, and testing fixtures.
 * Strictly per Phase 12 JOBORC-P12-15 and /docs/09-testing/*
 */

export const TESTING_VERSION = '0.1.0';

export * from './storage.fakes.js';
export * from './clock/index.js';
export * from './rng/index.js';
export * from './ids/index.js';
export * from './factories/index.js';
export * from './tenancy/index.js';
export * from './containers/index.js';
export * from './contracts/index.js';
export * from './quarantine/index.js';
export * from './assertions/index.js';
