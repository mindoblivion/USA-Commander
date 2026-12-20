#!/usr/bin/env node
// The Base44 auth scaffold was deleted in PR #20 and nothing imports the
// Base44 SDK or Vite plugin (vite.config.ts registers only react/tailwind).
// Keep the packages out of the dependency graph so the offline Android
// bundle and CI installs stay free of the unused realtime/axios tree.
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
const viteConfig = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf8');

test('package.json declares no @base44 dependency', () => {
  for (const section of ['dependencies', 'devDependencies']) {
    const names = Object.keys(pkg[section] ?? {});
    assert.deepEqual(names.filter(n => n.startsWith('@base44/')), [], section);
  }
});

test('package-lock.json contains no @base44 package', () => {
  const names = Object.keys(lock.packages ?? {});
  assert.deepEqual(names.filter(n => n.includes('@base44/')), []);
});

test('vite.config.ts does not register a Base44 plugin', () => {
  assert.doesNotMatch(viteConfig, /base44/i);
});
