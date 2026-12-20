#!/usr/bin/env node
/**
 * Regression tests for War Commander's persisted-save migration.
 *
 * Uses Node's built-in test runner and the already-installed TypeScript
 * compiler. No additional package or lockfile change is required.
 */
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

// Load the pure TypeScript save/data modules directly as CommonJS for tests.
// Their imports are local and type-only imports are erased by transpileModule.
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true
    },
    fileName: filename
  }).outputText;
  module._compile(compiled, filename);
};

const migration = require('../src/utils/saveMigration.ts');
const defaults = require('../src/data/gameDefaults.ts');

test('corrupt or non-object save payloads safely return null', () => {
  assert.equal(migration.parseSavePayload(null), null);
  assert.equal(migration.parseSavePayload(''), null);
  assert.equal(migration.parseSavePayload('{broken'), null);
  assert.equal(migration.parseSavePayload('null'), null);
  assert.equal(migration.parseSavePayload('[]'), null);
  assert.deepEqual(migration.parseSavePayload('{"cash":125}'), { cash: 125 });
});

test('cash sanitization rejects negative and non-finite balances', () => {
  assert.equal(migration.sanitizeCash(-1, 75), 75);
  assert.equal(migration.sanitizeCash(Number.NaN, 75), 75);
  assert.equal(migration.sanitizeCash(Number.POSITIVE_INFINITY, 75), 75);
  assert.equal(migration.sanitizeCash(125.9, 75), 125);
});

test('legacy setting names migrate without overwriting current keys', () => {
  const migrated = migration.migrateSettings({
    presidentialVoice: false,
    presidentialVoiceVolume: 0.25,
    commanderVoice: true
  });
  assert.equal(migrated.commanderVoice, true);
  assert.equal(migrated.commanderVoiceVolume, 0.25);
  assert.equal('presidentialVoice' in migrated, false);
  assert.equal('presidentialVoiceVolume' in migrated, false);
});

test('settings are clamped and nested values fall back safely', () => {
  const settings = migration.sanitizeSettings({
    graphicsQuality: 'ultra',
    fpsTarget: 120,
    renderScale: 9,
    masterVolume: 3,
    sfxVolume: -2,
    overlays: 'corrupt',
    socialAccounts: []
  });
  assert.equal(settings.graphicsQuality, 'ultra');
  assert.equal(settings.fpsTarget, 120);
  assert.equal(settings.renderScale, 1.25);
  assert.equal(settings.masterVolume, 1);
  assert.equal(settings.sfxVolume, 0);
  assert.deepEqual(settings.overlays, defaults.DEFAULT_GAME_SETTINGS.overlays);
  assert.deepEqual(settings.socialAccounts, defaults.DEFAULT_GAME_SETTINGS.socialAccounts);
});

test('strike asset migration keeps the highest duplicate level and restores current defaults', () => {
  const original = defaults.INITIAL_STRIKE_ASSETS[0];
  const migrated = migration.migrateStrikeAssets([
    { ...original, name: 'stale name', level: 2, currentCooldown: 12 },
    { ...original, name: 'duplicate stale name', level: 4, currentCooldown: 30 },
    { id: '', level: 99 }
  ]);
  assert.ok(migrated);
  const kept = migrated.find((asset) => asset.id === original.id);
  assert.equal(kept.level, 4);
  assert.equal(kept.name, original.name);
  assert.equal(kept.currentCooldown, 0);
  assert.equal(migrated.length, defaults.INITIAL_STRIKE_ASSETS.length);
  assert.deepEqual(migrated.map((asset) => asset.id), defaults.INITIAL_STRIKE_ASSETS.map((asset) => asset.id));
});

test('theater migration ignores unknown ids and preserves valid unlocks', () => {
  const first = defaults.COMBAT_THEATERS[0];
  const migrated = migration.migrateTheaters([
    { id: first.id, unlocked: true },
    { id: 'not-a-real-theater', unlocked: true }
  ]);
  assert.ok(migrated);
  assert.equal(migrated.length, defaults.COMBAT_THEATERS.length);
  assert.equal(migrated.find((theater) => theater.id === first.id).unlocked, true);
  assert.equal(migrated.some((theater) => theater.id === 'not-a-real-theater'), false);
});

test('vehicle upgrades reject unknown vehicles and clamp part levels', () => {
  const upgrades = migration.sanitizeVehicleUpgrades({
    activeVehicleId: 'not-a-vehicle',
    unlockedVehicles: ['not-a-vehicle'],
    ramPlowLevel: 99,
    turretGunLevel: -4,
    engineLevel: 0,
    armorLevel: 99,
    nitroLevel: 99
  });
  assert.equal(upgrades.activeVehicleId, defaults.DEFAULT_VEHICLE_UPGRADES.activeVehicleId);
  assert.deepEqual(upgrades.unlockedVehicles, ['jeep']);
  assert.equal(upgrades.ramPlowLevel, 5);
  assert.equal(upgrades.turretGunLevel, 0);
  assert.equal(upgrades.engineLevel, 1);
  assert.equal(upgrades.armorLevel, 5);
  assert.equal(upgrades.nitroLevel, 5);
});

test('claimed directives and crafted blueprints survive reload sanitization', () => {
  const directive = defaults.INITIAL_COMMANDER_DIRECTIVES[0];
  const directives = migration.sanitizeDirectives([
    { id: directive.id, currentAmount: 999, claimed: true }
  ]);
  const restoredDirective = directives.find((item) => item.id === directive.id);
  assert.equal(restoredDirective.currentAmount, directive.targetAmount);
  assert.equal(restoredDirective.completed, true);
  assert.equal(restoredDirective.claimed, true);

  const blueprint = defaults.INITIAL_BLUEPRINTS[0];
  const blueprints = migration.sanitizeBlueprints([
    { id: blueprint.id, currentFragments: 0, crafted: true }
  ]);
  const restoredBlueprint = blueprints.find((item) => item.id === blueprint.id);
  assert.equal(restoredBlueprint.crafted, true);
  assert.equal(restoredBlueprint.currentFragments, blueprint.fragmentsRequired);
});

test('calibration flags accept booleans only', () => {
  assert.deepEqual(migration.sanitizeCalibrations({
    napalmPools: 'true',
    depletedUranium: true
  }), {
    napalmPools: false,
    depletedUranium: true
  });
});
