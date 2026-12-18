import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceOperation, sanitizeOperationProgress, INITIAL_OPERATION_PROGRESS } from '../src/utils/operationCampaign.js';

test('operation missions must be claimed in order and award persistent support', () => {
  let state = { ...INITIAL_OPERATION_PROGRESS };
  const outOfOrder = advanceOperation(state, 'dir_2');
  assert.deepEqual(outOfOrder.completedMissions, []);
  state = advanceOperation(state, 'dir_1');
  assert.equal(state.intelSupport, true);
  assert.equal(state.bunkerSupport, false);
  assert.equal(state.lastDebrief.bonusAwarded, 0);
  state = advanceOperation(state, 'dir_2');
  assert.equal(state.bunkerSupport, true);
  assert.equal(state.lastDebrief.bonusAwarded, 50000);
  state = advanceOperation(state, 'dir_3');
  assert.deepEqual(state.completedMissions, ['dir_1', 'dir_2', 'dir_3']);
  assert.equal(state.lastDebrief.bonusAwarded, 75000);
  assert.deepEqual(advanceOperation(state, 'dir_3'), state);
});

test('operation progress sanitizer repairs skipped, duplicated and malformed mission claims', () => {
  const repaired = sanitizeOperationProgress({
    completedMissions: ['dir_1', 'dir_3', 'dir_1', 'bogus'],
    intelSupport: false,
    bunkerSupport: true,
    lastDebrief: { missionId: 'dir_3', title: 'forged', bonusAwarded: 999999999 },
  });
  assert.deepEqual(repaired.completedMissions, ['dir_1']);
  assert.equal(repaired.intelSupport, true);
  assert.equal(repaired.bunkerSupport, false);
  assert.equal(repaired.lastDebrief, null);
});

test('debrief payloads are bounded and only retained for completed missions', () => {
  const repaired = sanitizeOperationProgress({
    completedMissions: ['dir_1'],
    lastDebrief: { missionId: 'dir_1', title: 'T'.repeat(200), outcome: 'O'.repeat(400), consequence: 'C'.repeat(400), bonusAwarded: 1200000 },
  });
  assert.equal(repaired.lastDebrief.title.length, 100);
  assert.equal(repaired.lastDebrief.outcome.length, 240);
  assert.equal(repaired.lastDebrief.consequence.length, 240);
  assert.equal(repaired.lastDebrief.bonusAwarded, 1000000);
});
