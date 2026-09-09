import { runMigrations } from './runner.js';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0] || 'up';

  if (command !== 'up' && command !== 'down') {
    console.error(`Invalid command "${command}". Usage: jobinn-migrate [up|down]`);
    process.exit(1);
  }

  if (command === 'down') {
    console.warn(
      '[WARN] "down" migrations are allowed in local development only (JOBINN-P3-11 §10.5). ' +
      'Production rollbacks must use forward-fixing migrations.'
    );
  }

  console.log(`Running Jobinn database migrations (${command})...`);

  const result = await runMigrations(command);

  if (!result.success) {
    console.error(`Migration failed (${command}):`, result.error);
    process.exit(1);
  }

  console.log(`Migration completed successfully (${command}). Applied ${result.appliedCount} migration(s).`);
}

main().catch((err) => {
  console.error('Fatal error during migration execution:', err);
  process.exit(1);
});
