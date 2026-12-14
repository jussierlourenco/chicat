#!/usr/bin/env node
/** Validate synthetic POC content pack manifest, SHA-256 integrity, bytes, and safety rules */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const publicDir = path.resolve(process.cwd(), 'public');
const manifestPath = path.join(publicDir, 'packs', 'poc-v1', 'manifest.json');

if (!fs.existsSync(manifestPath)) {
  console.error('Missing manifest.json at', manifestPath);
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const errors = [];

if (!manifest.version || typeof manifest.schemaVersion !== 'number' || !Array.isArray(manifest.assets)) {
  errors.push('Invalid manifest header');
}

const seenIds = new Set();
let totalBytes = 0;

for (const asset of manifest.assets ?? []) {
  if (!asset.id || seenIds.has(asset.id)) {
    errors.push(`Duplicate or missing asset id: ${asset.id}`);
  }
  seenIds.add(asset.id);
  if (!asset.path || !asset.path.startsWith('/packs/')) {
    errors.push(`Invalid asset path for ${asset.id}: ${asset.path}`);
    continue;
  }
  const diskPath = path.join(publicDir, asset.path.replace(/^\//, ''));
  if (!fs.existsSync(diskPath)) {
    errors.push(`Missing asset file on disk: ${diskPath}`);
    continue;
  }
  const buf = fs.readFileSync(diskPath);
  const actualHash = crypto.createHash('sha256').update(buf).digest('hex');
  if (actualHash !== asset.sha256) {
    errors.push(`SHA-256 mismatch for ${asset.id}: expected ${asset.sha256}, got ${actualHash}`);
  }
  if (buf.byteLength !== asset.bytes) {
    errors.push(`Byte size mismatch for ${asset.id}: expected ${asset.bytes}, got ${buf.byteLength}`);
  }
  if (!asset.provenanceId) {
    errors.push(`Missing provenanceId for ${asset.id}`);
  }
  totalBytes += buf.byteLength;
}

if (totalBytes > 60 * 1024 * 1024) {
  errors.push(`Pack exceeds 60MB NFR-003 ceiling: ${totalBytes} bytes`);
}

if (errors.length > 0) {
  console.error('Content validation failed:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`validate:content passed (${manifest.assets.length} assets, ${totalBytes} bytes total, all SHA-256 verified)`);
