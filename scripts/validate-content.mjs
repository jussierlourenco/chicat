#!/usr/bin/env node
/** Validate pack manifests (SHA-256, sizes, provenance) AND T-CONT01/T-ART01 MVP catalog coverage */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const publicDir = path.join(rootDir, 'public');
const packsDir = path.join(publicDir, 'packs');

if (!fs.existsSync(packsDir)) {
  console.error('Missing public/packs directory');
  process.exit(1);
}

const packDirs = fs
  .readdirSync(packsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

if (packDirs.length === 0) {
  console.error('No pack directories found in public/packs');
  process.exit(1);
}

const errors = [];
let checkedAssets = 0;

for (const packName of packDirs) {
  const manifestPath = path.join(packsDir, packName, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    errors.push(`Missing manifest.json in ${packName}`);
    continue;
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.version !== packName || typeof manifest.schemaVersion !== 'number' || !Array.isArray(manifest.assets)) {
    errors.push(`Invalid manifest header in ${packName}`);
    continue;
  }

  const seen = new Set();
  let totalBytes = 0;
  for (const asset of manifest.assets) {
    if (!asset.id || seen.has(asset.id)) {
      errors.push(`${packName}: duplicate or missing asset id ${asset.id}`);
    }
    seen.add(asset.id);
    if (!asset.path || !asset.path.startsWith(`/packs/${packName}/`)) {
      errors.push(`${packName}: invalid asset path ${asset.path}`);
      continue;
    }
    const diskPath = path.join(publicDir, asset.path.replace(/^\//, ''));
    if (!fs.existsSync(diskPath)) {
      errors.push(`${packName}: missing file ${diskPath}`);
      continue;
    }
    const buf = fs.readFileSync(diskPath);
    const actualHash = crypto.createHash('sha256').update(buf).digest('hex');
    if (actualHash !== asset.sha256) {
      errors.push(`${packName}: SHA-256 mismatch for ${asset.id}`);
    }
    if (buf.byteLength !== asset.bytes) {
      errors.push(`${packName}: byteLength mismatch for ${asset.id}`);
    }
    if (!asset.provenanceId) {
      errors.push(`${packName}: missing provenanceId for ${asset.id}`);
    }
    totalBytes += buf.byteLength;
    checkedAssets += 1;
  }

  if (totalBytes > 60 * 1024 * 1024) {
    errors.push(`${packName}: exceeds 60MB NFR-003 ceiling`);
  }
}

// Verify T-CONT01 structural catalog markers in src/content/mvpCatalog.ts
const catalogPath = path.join(rootDir, 'src', 'content', 'mvpCatalog.ts');
if (!fs.existsSync(catalogPath)) {
  errors.push('Missing src/content/mvpCatalog.ts');
} else {
  const catalogSrc = fs.readFileSync(catalogPath, 'utf8');
  const wordIds = new Set([...catalogSrc.matchAll(/\['(W\d{3})'/g)].map((m) => m[1]));
  const missionIds = new Set([...catalogSrc.matchAll(/id:\s*'(M\d{2})'/g)].map((m) => m[1]));
  const stepIds = new Set([...catalogSrc.matchAll(/id:\s*'(m\d{2}-step-\d)'/g)].map((m) => m[1]));
  if (wordIds.size !== 50) errors.push(`Expected 50 unique words in mvpCatalog.ts, got ${wordIds.size}`);
  if (missionIds.size !== 20) errors.push(`Expected 20 unique missions in mvpCatalog.ts, got ${missionIds.size}`);
  if (stepIds.size !== 60) errors.push(`Expected 60 mission steps in mvpCatalog.ts, got ${stepIds.size}`);
}

if (errors.length > 0) {
  console.error('Content validation failed:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`validate:content passed (${packDirs.length} packs, ${checkedAssets} assets SHA-256 verified, 50 words / 20 missions / 60 steps verified)`);
