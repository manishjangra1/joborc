import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const domainDir = path.join(rootDir, 'packages');
const packages = fs.readdirSync(domainDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name.startsWith('domain-'))
  .map((d) => path.join(domainDir, d.name));

let errors = 0;
const bannedPatterns = [
  /@jobinn\/api/,
  /@jobinn\/worker/,
  /@jobinn\/infra-/,
  /\.\.\/\.\.\/apps/,
  /\.\.\/\.\.\/packages\/infra-/,
];

function checkDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist') {
        checkDir(fullPath);
      }
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.js')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      for (const pattern of bannedPatterns) {
        if (pattern.test(content)) {
          console.error(`Boundary violation in ${fullPath}: banned import pattern ${pattern}`);
          errors++;
        }
      }
    }
  }
}

for (const pkg of packages) {
  checkDir(pkg);
}

if (errors > 0) {
  console.error(`Found ${errors} boundary violation(s)!`);
  process.exit(1);
} else {
  console.log('Clean Architecture boundary check passed: domain packages have zero app/infra imports.');
}
