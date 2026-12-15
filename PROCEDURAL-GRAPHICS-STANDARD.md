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

## Punchy sound and particle feedback

- Every core action needs an audible and visual response: attack/use, confirmed hit, heavy/critical hit, damage received, pickup/reward, interaction confirmation, objective completion and boss phase/defeat.
- Sound effects should be short, layered and game-specific: transient attack/click + tonal/body component + restrained tail. Reserve sub-bass, wide noise bursts and longer tails for genuinely heavy actions. Avoid clipping, repetitive ear fatigue and overlapping spam; use cooldowns/voice limits for repeated events.
- Generate effects procedurally or bundle original local effects. No runtime third-party sound downloads. Audio must respect mute, SFX volume, mobile audio-unlock rules and app background lifecycle.
- Use pooled, bounded particle emitters for hit sparks, dust, debris, elemental/growth effects, pickups and boss moments. Burst size/lifetime must scale with action intensity and device quality; avoid per-frame allocations.
- Reduced-motion / reduced-flash settings must suppress or simplify screen shake, flashes and dense particles without hiding gameplay information.
- Tie particles and sound to resolved gameplay events (confirmed hits, actual pickups, completed actions), not merely animation starts. No false hit confirmations.
- Acceptance: verify mute/volume, rapid-fire load, background/resume, low-quality mode, reduced motion, and no audio clipping or runaway particle allocation.
