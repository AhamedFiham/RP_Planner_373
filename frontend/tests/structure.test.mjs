import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = folder => readdirSync(join(root, folder), { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(join(folder, entry.name)) : [join(folder, entry.name)]);
const files = ['app', 'components', 'features'].flatMap(walk).filter(file => /\.(jsx?|mjs)$/.test(file));
const imports = files.flatMap(file => [...readFileSync(join(root, file), 'utf8')
  .matchAll(/(?:from|import)\s*\(?\s*['"]((?:@\/|\.{1,2}\/)[^'"]+)['"]/g)]
  .map(([, path]) => ({ file, target: path.startsWith('@/') ? join(root, path.slice(2)) : join(root, dirname(file), path) })));

test('every local import points at a real file', () => {
  assert.ok(imports.length > 50);
  for (const { file, target } of imports) {
    assert.ok(['', '.js', '.jsx'].some(extension => existsSync(target + extension)), `${file} -> ${relative(root, target)}`);
  }
});

test('features do not import from each other', () => {
  const feature = path => path.replaceAll('\\', '/').match(/^features\/([^/]+)/)?.[1];
  for (const { file, target } of imports) {
    const from = feature(file), to = feature(relative(root, target));
    if (from && to) assert.equal(to, from, `${file} imports from features/${to}`);
  }
});
