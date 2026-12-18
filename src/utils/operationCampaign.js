const MISSION_ORDER = ['dir_1', 'dir_2', 'dir_3'];

export const INITIAL_OPERATION_PROGRESS = Object.freeze({
  completedMissions: [],
  intelSupport: false,
  bunkerSupport: false,
  lastDebrief: null,
});

const DEBRIEFS = {
  dir_1: {
    missionId: 'dir_1',
    title: 'FIRST STRIKE PROTOCOL — DEBRIEF',
    outcome: 'Five hostile structures were neutralized. Recon teams recovered the enemy radar signature map.',
    consequence: 'Radar intelligence is now available. The next operation mission receives a $50,000 intelligence support bonus.',
    bonusAwarded: 0,
  },
  dir_2: {
    missionId: 'dir_2',
    title: 'DECAPITATE ENEMY RADAR — DEBRIEF',
    outcome: 'The radar and air-defense network has been disabled. Follow-on targeting data is secured.',
    consequence: 'Radar intelligence added $50,000 to this mission. A bunker-breach support package is unlocked for the final mission.',
    bonusAwarded: 50000,
  },
  dir_3: {
    missionId: 'dir_3',
    title: 'BUNKER BUSTER PRIORITY — DEBRIEF',
    outcome: 'The reinforced command bunkers were destroyed. The operation objective is complete.',
    consequence: 'Bunker-breach support added $75,000 to the final mission. Operation Iron Covenant is complete.',
    bonusAwarded: 75000,
  },
};

export function sanitizeOperationProgress(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...INITIAL_OPERATION_PROGRESS, completedMissions: [] };
  }
  const incoming = Array.isArray(value.completedMissions) ? value.completedMissions : [];
  const completedMissions = [];
  for (const id of MISSION_ORDER) {
    if (!incoming.includes(id)) break;
    completedMissions.push(id);
  }
  const rawDebrief = value.lastDebrief;
  const lastDebrief = rawDebrief && typeof rawDebrief === 'object'
    && completedMissions.includes(rawDebrief.missionId)
    ? {
        missionId: rawDebrief.missionId,
        title: typeof rawDebrief.title === 'string' ? rawDebrief.title.slice(0, 100) : '',
        outcome: typeof rawDebrief.outcome === 'string' ? rawDebrief.outcome.slice(0, 240) : '',
        consequence: typeof rawDebrief.consequence === 'string' ? rawDebrief.consequence.slice(0, 240) : '',
        bonusAwarded: Number.isFinite(rawDebrief.bonusAwarded)
          ? Math.max(0, Math.min(1000000, Math.floor(rawDebrief.bonusAwarded))) : 0,
      }
    : null;
  return {
    completedMissions,
    intelSupport: completedMissions.includes('dir_1'),
    bunkerSupport: completedMissions.includes('dir_2'),
    lastDebrief,
  };
}

export function advanceOperation(progress, directiveId) {
  const current = sanitizeOperationProgress(progress);
  const nextMission = MISSION_ORDER[current.completedMissions.length];
  if (!nextMission || directiveId !== nextMission) return current;
  const completedMissions = [...current.completedMissions, nextMission];
  const debrief = DEBRIEFS[nextMission];
  return {
    completedMissions,
    intelSupport: completedMissions.includes('dir_1'),
    bunkerSupport: completedMissions.includes('dir_2'),
    lastDebrief: { ...debrief },
  };
}
