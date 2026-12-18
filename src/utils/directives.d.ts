export type DirectiveKillVia = 'ram' | 'strike';
export function directiveMatchesKill(
  targetType: string,
  structureType: string,
  via: DirectiveKillVia,
  isThunder?: boolean,
): boolean;
export function nextUnclaimedDirectiveIndex(
  directives: ReadonlyArray<{ id: string; claimed?: boolean }>,
  currentIndex: number,
  justClaimedId: string,
): number;
