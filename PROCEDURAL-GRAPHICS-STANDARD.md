# Procedural Graphics Standard

## Direction
Procedural graphics are the default for tactical maps, battlefield dressing, effects and scenario variation. Preserve the game's military strategy readability and grounded visual style.

## Required runtime systems
- Generate theaters, terrain features, coastlines, roads, rivers, vegetation, structures and resource placement from seeded scenario data.
- Use reusable parametric meshes/materials and instancing for common battlefield assets; keep important vehicle/ship silhouettes authored when they improve recognition.
- Generate combat effects, wakes, muzzle flashes, explosions, smoke, impacts, weather and selection/command feedback at runtime.
- Ensure terrain, pathfinding, collision, line-of-sight and visible meshes use the same scenario parameters.
- Expose deterministic scenario seeds and validation for fair/reproducible missions.

## Allowed authored assets
Signature units, faction insignia, store art, logos and audio may remain authored. Ordinary terrain variation, repeated props and combat effects should be procedural.

## Acceptance
All core theaters must render offline and remain tactically legible at phone scale. Validate seed reproducibility, navigation/line-of-sight alignment, memory limits, pooled effects and low-end Android quality tiers.
