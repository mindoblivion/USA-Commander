#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const manifest = fs.readFileSync(path.join(root, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
const legacy = fs.readFileSync(path.join(root, 'android/app/src/main/res/xml/backup_rules.xml'), 'utf8');
const modern = fs.readFileSync(path.join(root, 'android/app/src/main/res/xml/data_extraction_rules.xml'), 'utf8');

test('Android manifest disables automatic backup and references both rule sets', () => {
  assert.match(manifest, /android:allowBackup="false"/);
  assert.match(manifest, /android:fullBackupContent="@xml\/backup_rules"/);
  assert.match(manifest, /android:dataExtractionRules="@xml\/data_extraction_rules"/);
});

test('legacy backup rules exclude every supported app-data domain', () => {
  for (const domain of ['file', 'database', 'sharedpref', 'external', 'root']) {
    assert.match(legacy, new RegExp('<exclude\\s+domain="' + domain + '"\\s+path="\\."'));
  }
});

test('Android 12+ rules explicitly exclude cloud backup and device transfer', () => {
  assert.match(modern, /<cloud-backup>/);
  assert.match(modern, /<device-transfer>/);
  for (const domain of ['file', 'database', 'sharedpref', 'external', 'root', 'device_file', 'device_database', 'device_sharedpref', 'device_root']) {
    const exclusion = new RegExp('<exclude\\s+domain="' + domain + '"\\s+path="\\."', 'g');
    assert.equal((modern.match(exclusion) || []).length, 2, domain + ' must be excluded from cloud and device transfer');
  }
});
