// Commander directive credit rules — one pure module for both kill paths.
//
// The ram path and the strike path each carried an inline copy of these
// rules and they drifted (ram credited fewer structure types than strikes,
// contradicting the printed directive text). Both paths now call
// directiveMatchesKill; scripts/test-directives.mjs pins the table.
//
// via: 'ram' (jeep collision kill) | 'strike' (air strike kill).
// isThunder: the strike asset was the Thunder Bomb (strike path only).
export function directiveMatchesKill(targetType, structureType, via, isThunder = false) {
  switch (targetType) {
    case 'any':
      return true;
    case 'jeep_ram':
      return via === 'ram';
    case 'radar':
      return structureType === 'radar' || structureType === 'air_defense';
    case 'bunker':
      return structureType === 'bunker';
    case 'refinery':
      return structureType === 'refinery' || structureType === 'factory';
    case 'thunder':
      return via === 'strike' && isThunder === true;
    default:
      return false;
  }
}

// Index of the next directive that still owes a bounty, scanning forward
// from currentIndex (wrapping). The just-claimed directive never counts,
// even though its claimed flag may not have landed in this snapshot yet.
// Returns currentIndex when every directive is claimed.
export function nextUnclaimedDirectiveIndex(directives, currentIndex, justClaimedId) {
  if (!Array.isArray(directives) || directives.length === 0) return 0;
  const start = Number.isFinite(currentIndex)
    ? Math.min(directives.length - 1, Math.max(0, Math.floor(currentIndex)))
    : 0;
  for (let step = 1; step <= directives.length; step += 1) {
    const idx = (start + step) % directives.length;
    const dir = directives[idx];
    if (dir && dir.id !== justClaimedId && !dir.claimed) return idx;
  }
  return start;
}
