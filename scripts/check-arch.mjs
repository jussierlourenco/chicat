#!/usr/bin/env node
/** Enforce layered architecture boundaries and privacy/safety rules from 02-TRD.md */
import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve(process.cwd(), 'src');
const violations = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const files = walk(srcDir).filter((f) => /\.(ts|tsx)$/.test(f));

for (const file of files) {
  const rel = path.relative(srcDir, file).replace(/\\/g, '/');
  const content = fs.readFileSync(file, 'utf8');
  const imports = [...content.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);

  if (rel.startsWith('domain/')) {
    for (const imp of imports) {
      if (
        imp.includes('react') ||
        imp.includes('next') ||
        imp.includes('phaser') ||
        imp.includes('adapters') ||
        imp.includes('application') ||
        imp.includes('components')
      ) {
        violations.push(`${rel}: domain cannot import ${imp}`);
      }
    }
  }

  if (rel.startsWith('game/')) {
    for (const imp of imports) {
      if (imp.includes('adapters/idb') || imp.includes('domain') || imp.includes('application')) {
        violations.push(`${rel}: game layer cannot directly import ${imp}`);
      }
    }
  }

  if (/https?:\/\//i.test(content)) {
    violations.push(`${rel}: external URL literal forbidden in client runtime`);
  }
}

if (violations.length > 0) {
  console.error('Architecture violations:\n' + violations.join('\n'));
  process.exit(1);
}

console.log(`lint:arch passed (${files.length} source files checked, 0 violations)`);
