#!/usr/bin/env node
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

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

const hull = require('../src/utils/hull.ts');

const catalog = [
  { id: 'jeep', armor: 1200 },
  { id: 'tank', armor: 2500 }
];

test('hull capacity applies the documented armor multipliers', () => {
  const expected = [1200, 1620, 2160, 3000, 4200];
  expected.forEach((value, index) => {
    assert.equal(hull.maxHullFor(catalog, { activeVehicleId: 'jeep', armorLevel: index + 1 }), value);
  });
});

test('hull capacity clamps armor levels to the supported range', () => {
  assert.equal(hull.maxHullFor(catalog, { activeVehicleId: 'jeep', armorLevel: 0 }), 1200);
  assert.equal(hull.maxHullFor(catalog, { activeVehicleId: 'jeep', armorLevel: 99 }), 4200);
  assert.equal(hull.maxHullFor(catalog, { activeVehicleId: 'jeep', armorLevel: 2.6 }), 2160);
});

test('unknown active vehicle safely uses the base hull fallback', () => {
  assert.equal(hull.maxHullFor(catalog, { activeVehicleId: 'missing', armorLevel: 1 }), 1000);
});

test('non-finite armor levels safely fall back to the base armor tier', () => {
  for (const armorLevel of [
    Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY,
    undefined, null, '3'
  ]) {
    assert.equal(hull.maxHullFor(catalog, { activeVehicleId: 'jeep', armorLevel }), 1200);
  }
});

test('repair fee is ten percent rounded down', () => {
  assert.equal(hull.repairFeeFor(999), 99);
  assert.equal(hull.repairFeeFor(1000), 100);
  assert.equal(hull.repairFeeFor(1999), 199);
});

test('repair fee never exceeds the documented cap', () => {
  assert.equal(hull.repairFeeFor(500000), hull.REPAIR_FEE_CAP);
  assert.equal(hull.repairFeeFor(10000000), 50000);
});

test('invalid and non-positive cash never produces a repair fee', () => {
  for (const cash of [-1, 0, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    assert.equal(hull.repairFeeFor(cash), 0);
  }
});

test('redeploy grace and field-repair delay remain aligned with gameplay docs', () => {
  assert.equal(hull.REDEPLOY_GRACE_MS, 5000);
  assert.equal(hull.HULL_REGEN_DELAY_MS, 6000);
  assert.equal(hull.HULL_REGEN_PER_SEC, 0.03);
});

test('field repairs only run during active foreground gameplay', () => {
  const eligible = [true, false, false, false, 6000];
  assert.equal(hull.canRegenerateHull(...eligible), true);
  assert.equal(hull.canRegenerateHull(false, false, false, false, 6000), false, 'title screen');
  assert.equal(hull.canRegenerateHull(true, true, false, false, 6000), false, 'manual pause');
  assert.equal(hull.canRegenerateHull(true, false, true, false, 6000), false, 'background');
  assert.equal(hull.canRegenerateHull(true, false, false, true, 6000), false, 'destroyed vehicle');
  assert.equal(hull.canRegenerateHull(true, false, false, false, 5999), false, 'repair delay');
  assert.equal(hull.canRegenerateHull(true, false, false, false, Number.NaN), false, 'invalid elapsed time');
});


test('strike cooldowns advance only during active foreground gameplay', () => {
  assert.equal(hull.shouldAdvanceStrikeCooldown(true, false, false, false), true);
  assert.equal(hull.shouldAdvanceStrikeCooldown(false, false, false, false), false, 'title screen');
  assert.equal(hull.shouldAdvanceStrikeCooldown(true, true, false, false), false, 'manual pause');
  assert.equal(hull.shouldAdvanceStrikeCooldown(true, false, true, false), false, 'background');
  assert.equal(hull.shouldAdvanceStrikeCooldown(true, false, false, true), false, 'modal or destroyed state');
});
