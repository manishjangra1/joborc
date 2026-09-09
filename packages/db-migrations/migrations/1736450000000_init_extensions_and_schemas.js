/**
 * Migration: 1736450000000_init_extensions_and_schemas
 * Purpose: Initialize required PostgreSQL extensions and domain schemas.
 * References: JOBINN-P3-03 §6, JOBINN-P3-04 §6, JOBINN-P3-11 §6
 */

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function up(pgm) {
  // Required for case-insensitive email indexing in identity domain
  pgm.sql('CREATE EXTENSION IF NOT EXISTS citext;');

  // Core domain schemas
  pgm.sql('CREATE SCHEMA IF NOT EXISTS identity;');
  pgm.sql('CREATE SCHEMA IF NOT EXISTS jobs;');
}

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export async function down(pgm) {
  pgm.sql('DROP SCHEMA IF EXISTS jobs CASCADE;');
  pgm.sql('DROP SCHEMA IF EXISTS identity CASCADE;');
  pgm.sql('DROP EXTENSION IF EXISTS citext;');
}
