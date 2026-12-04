// Re-hashes every file listed in the committed evidence index and fails on any mismatch (no git needed, safe in CI).
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '../..');
const idx = JSON.parse(readFileSync(resolve(import.meta.dirname, '../dist/evidence/v2/evidence_index.json'), 'utf8'));
let bad = 0;
for (const it of [...idx.items, ...idx.files]) {
  const h = createHash('sha256').update(readFileSync(resolve(root, it.path))).digest('hex');
  if (h !== it.sha256 || (it.manifest_sha256 && h !== it.manifest_sha256)) { bad++; console.error('MISMATCH', it.path); }
}
console.log(`evidence hashes: ${idx.items.length + idx.files.length} files checked, ${bad} mismatches`);
process.exit(bad ? 1 : 0);
