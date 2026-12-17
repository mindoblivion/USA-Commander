# USA Commander — physical Android device acceptance

**Candidate:** production-signed release build from `main`  
**Package:** `com.phatass.usacommander`  
**Status:** not yet device-tested. Latest pre-backup-hardening main Android validation: [run 50012222978](https://github.com/mindoblivion/USA-Commander/actions/runs/50012222978), commit `cf3be2e8a5b72ac1f89ef842e45ac99df55df65c`, version `1.0` / code `1`. [Download CI-only artifact 17095548215](https://github.com/mindoblivion/USA-Commander/actions/runs/50012222978/artifacts/17095548215). The run passed type-check, save migration/corruption recovery tests, web build, Android-only offline sync, Firebase-absence scan, Android unit tests, release lint, debug/release APK+AAB packaging, ephemeral signer verification, 16 KB checks and offline merged-manifest assertion. It includes the merged Kenney palette repair for all 14 affected GLB references. The artifact is signed with an ephemeral key and is for disposable device QA only. Never upload it to Play. This validation predates the December 17 backup-rule changes and does not validate the current main head.

## Install and launch

- [ ] Record commit SHA, versionName/versionCode, AAB/APK artifact and signer fingerprint.
- [ ] Prefer the production-key-signed release APK. A CI-only ephemeral-key release APK may be used for a disposable smoke test, but it is not a Play upload and cannot update an install signed by the production key.
- [ ] Confirm launcher icon, app label, splash screen and landscape orientation.
- [ ] Cold launch, background/resume, rotate if supported and relaunch after force-stop.
- [ ] Confirm no network/permission prompt and no crash or blank screen.

## Gameplay

- [ ] Complete How to Play and first mission.
- [ ] Test drive, steer, throttle/brake, camera controls and touch responsiveness.
- [ ] Test nitro, controlled ram, strike/air support and cooldown/availability prompts.
- [ ] Verify hull damage, repair/redeploy and failure/victory transitions.
- [ ] Test each mission objective and all available enemy/vehicle types.
- [ ] Verify mission rewards, upgrades and unlocks are granted once and persist.
- [ ] Test pause/resume, settings and reset-data flow.
- [ ] Confirm all labels and HUD text remain fictionalized; no removed real-world brand/designation text returns.

## Save, offline and lifecycle

- [ ] Inspect the merged release manifest: `allowBackup=false`, `fullBackupContent=@xml/backup_rules`, and `dataExtractionRules=@xml/data_extraction_rules`.
- [ ] Verify legacy backup rules exclude file, database, shared preferences, external and root domains.
- [ ] Verify Android 12+ cloud-backup and device-transfer sections exclude all app-data domains.
- [ ] On representative Android 12+ devices (including the primary Samsung test phone), perform or inspect a real device-to-device migration where practical; record OEM/model behavior. Do not claim universal D2D behavior from manifest inspection alone.

- [ ] Complete a mission, force-stop and relaunch; verify expected local progress.
- [ ] Confirm settings and progression persist after process death.
- [ ] Enable airplane mode and verify the full Android game remains playable.
- [ ] Confirm no Firebase, auth, cloud, chat, leaderboard or online UI appears in the native build.
- [ ] Confirm uninstall/clear-storage removes local progress as documented.

## Device performance and layout

- [ ] Test at least 15 minutes of continuous play.
- [ ] Record frame pacing, thermal behavior, memory pressure, audio and haptics.
- [ ] Check HUD, safe areas, system bars, punch-hole/cutout and landscape phone layout.
- [ ] Test a tablet or larger-screen layout.
- [ ] Test a lower-end device and record any graphics/performance reductions.
- [ ] Review crashes and Android logcat for the release build.

## Acceptance record

| Field | Result |
|---|---|
| Device / Android version | ☐ Record |
| Tested commit | ☐ Record |
| Version / code | 1.0 / 1 |
| Signer fingerprint | ☐ Match SIGNING-CUSTODY.md |
| Gameplay / mission pass | ☐ Pass / ☐ Fail |
| Save / lifecycle pass | ☐ Pass / ☐ Fail |
| Offline / permissions pass | ☐ Pass / ☐ Fail |
| Performance / layout pass | ☐ Pass / ☐ Fail |
| Defects | ☐ Record |

Release gate: no crash, save-loss, control-blocking, privacy, offline or performance blocker remains.


## Audio and procedural combat effects

- [ ] Confirm the original title theme starts on the first user gesture and switches cleanly to the tactical theme when a mission begins.
- [ ] Confirm music remains clearly below weapon fire, explosions, impacts, alerts and UI feedback; test volume, mute and background/resume behavior.
- [ ] Trigger strikes, air support, explosions, fire pools and debris; confirm effects are readable, bounded and do not obscure tactical controls or cause frame drops.
- [ ] Complete a long encounter and verify transient effects are cleaned up after expiry, scene changes and app lifecycle transitions.
