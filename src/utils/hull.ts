import type { VehicleCatalogItem, VehicleUpgradeState } from '../types/game';

/** Durability multiplier per composite armor level (matches the Hangar copy: +35/+80/+150/+250%). */
export const ARMOR_LEVEL_MULTIPLIER = [1, 1.35, 1.8, 2.5, 3.5] as const;

/** Seconds without taking fire before field repairs start. */
export const HULL_REGEN_DELAY_MS = 6000;
/** Share of max hull recovered per second during field repairs. */
export const HULL_REGEN_PER_SEC = 0.03;
/** Recovery fee: 10% of the war chest, capped so a rich player is not wiped out. */
export const REPAIR_FEE_RATE = 0.1;
export const REPAIR_FEE_CAP = 50000;

export function maxHullFor(catalog: VehicleCatalogItem[], upgrades: VehicleUpgradeState): number {
  const base = catalog.find((v) => v.id === upgrades.activeVehicleId)?.armor ?? 1000;
  const rawLevel = upgrades.armorLevel;
  const lvl = Number.isFinite(rawLevel) ? Math.min(5, Math.max(1, Math.round(rawLevel))) : 1;
  return Math.round(base * ARMOR_LEVEL_MULTIPLIER[lvl - 1]);
}

export function repairFeeFor(cash: number): number {
  if (!Number.isFinite(cash) || cash <= 0) return 0;
  return Math.min(REPAIR_FEE_CAP, Math.floor(cash * REPAIR_FEE_RATE));
}

/** Hostile fire is ignored for this long after a redeploy. */
export const REDEPLOY_GRACE_MS = 5000;

/** Field repair is a gameplay simulation effect, never a title/pause/background reward. */
export function canRegenerateHull(
  inGame: boolean,
  paused: boolean,
  documentHidden: boolean,
  vehicleDestroyed: boolean,
  elapsedSinceHitMs: number,
): boolean {
  return inGame
    && !paused
    && !documentHidden
    && !vehicleDestroyed
    && Number.isFinite(elapsedSinceHitMs)
    && elapsedSinceHitMs >= HULL_REGEN_DELAY_MS;
}


/** Strike cooldowns advance only during active, unpaused, foreground gameplay. */
export function shouldAdvanceStrikeCooldown(
  inGame: boolean,
  paused: boolean,
  documentHidden: boolean,
  modalOpen: boolean,
): boolean {
  return inGame && !paused && !documentHidden && !modalOpen;
}
