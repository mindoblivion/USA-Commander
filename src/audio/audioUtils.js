/** Clamp an audio slider while preserving the last safe value for invalid inputs.
 * @param {number} value
 * @param {number} fallback
 * @returns {number}
 */
export function normalizeAudioVolume(value, fallback = 0) {
  const safeFallback = Number.isFinite(fallback) ? Math.max(0, Math.min(1, fallback)) : 0;
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : safeFallback;
}
