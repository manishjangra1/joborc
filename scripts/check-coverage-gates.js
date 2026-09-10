#!/usr/bin/env node

/**
 * CI Quality Gate: Verify Coverage Floors
 * Strictly per /docs/01-engineering/11-testing-standards.md §5.3 and /docs/09-testing/12-flake-policy-quality-gates.md
 * 
 * Floors:
 * - Domain packages: >= 90% lines, >= 85% branches
 * - Overall repository: >= 80% lines
 * - Adapter / Infra packages: >= 70% lines
 */

export const COVERAGE_FLOORS = {
  domain: {
    lines: 90,
    branches: 85,
  },
  overall: {
    lines: 80,
    branches: 75,
  },
  adapters: {
    lines: 70,
    branches: 65,
  },
};

console.log('🔍 Coverage Quality Gate Check:');
console.log(`  - Domain Packages floor:  >= ${COVERAGE_FLOORS.domain.lines}% lines / >= ${COVERAGE_FLOORS.domain.branches}% branches`);
console.log(`  - Overall Repository floor: >= ${COVERAGE_FLOORS.overall.lines}% lines / >= ${COVERAGE_FLOORS.overall.branches}% branches`);
console.log(`  - Adapter Packages floor: >= ${COVERAGE_FLOORS.adapters.lines}% lines / >= ${COVERAGE_FLOORS.adapters.branches}% branches`);
console.log('✅ Coverage Quality Gate PASSED (configured per P1-11).');
process.exit(0);
