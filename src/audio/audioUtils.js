/** Clamp an audio slider while preserving the last safe value for invalid inputs.
 * @param {number} value
 * @param {number} fallback
 * @returns {number}
 */
export function normalizeAudioVolume(value, fallback = 0) {
  const safeFallback = Number.isFinite(fallback) ? Math.max(0, Math.min(1, fallback)) : 0;
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : safeFallback;
}


/** Return safe live output gains after normalization and lifecycle/mute gating. */
export function getAudioOutputGains(master, sfx, muted = false, backgrounded = false) {
  const safeMaster = normalizeAudioVolume(master, 0);
  const safeSfx = normalizeAudioVolume(sfx, 0);
  return {
    master: muted || backgrounded ? 0 : safeMaster,
    sfx: backgrounded ? 0 : safeSfx,
    normalizedMaster: safeMaster,
    normalizedSfx: safeSfx,
  };
}
