# Google Play release — USA Commander: Tactical Strike 3D

## Scope decisions (2026-12-08 finishing pass)
- **Android v1 is offline/local-only.** Chat, co-op presence, Google sign-in, cloud save and leaderboard are disabled in the Capacitor native shell (`src/utils/platform.ts`); they remain web-only. This removes UGC moderation, account-deletion and most Data Safety obligations for v1.
- No ads, no IAP, no analytics. No Android permissions (INTERNET removed). `allowBackup=false` plus legacy and Android 12+ extraction rules explicitly exclude app data from cloud backup and device-to-device transfer; verify the merged release manifest and OEM behavior on physical devices.
- **Firebase is excluded from the Android build entirely** (2026-12-08 policy pass): `npm run build:android` (vite `--mode android`) aliases `firebase/app|auth|firestore` to the inert `src/firebase/nativeStub.ts` and empties the project config, so the AAB ships no Firebase SDK code and no project identifiers. Runtime `isNativeApp()` gating remains as defense in depth. The web build uses the real SDK unchanged. Always build the Play bundle via `npm run android:sync`, never a plain `npm run build`.
- Civilian pedestrian targets removed (armed Iron Legion sentries only); residential/commercial building targets renamed as Legion-occupied strongpoints/posts; real-person-parody directive lines replaced with neutral fictional orders; NORAD/NATO/USAF/Pentagon/Joint Chiefs/DARPA/Jeep/Willys/Humvee/Kevlar/Browning wording removed to avoid implied endorsement/trademark use (2026-12-08 policy pass completed the earlier cleanup, which had missed in-HUD vehicle labels and modal headers). Scene labels were fictionalized 2026-12-09 (MB-2 Bastion tank, Skyeye-3 satellite), and the last exact real-world designations were fictionalized 2026-12-11 (AH-64D→WG-64 Warhawk, A-10→VA-10 Thunderhog, SR-72→HX-72 Nightdart, Stryker→MW-8 Ironclad HUD label, M1151→T-1151 HUD label, Ghostrider/Spooky→Specter, M2/M61 Vulcan/Chobham wording removed; internal save ids unchanged). No real weapon branding remains in player-facing text; keep it out of the store listing, icon and screenshot captions too.
- Unreferenced art (battle-pass banner, contact sheet, unit/enemy/menu art, ~7 MB) removed from the shipped bundle; archived outside the repo by the audit, not deleted from history.
- Remote Google Fonts removed so the app makes zero third-party requests offline; system font stacks are used.

## Build

Use **JDK 21** with the committed Android Gradle wrapper (Capacitor 8.6 compiles its native Java sources for release 21). Latest main CI at the Dec 18, 2026 audit: [50365795041](https://github.com/mindoblivion/USA-Commander/actions/runs/50365795041) passed on commit `44f4fe6d6ef4` (the same gate as the historical Dec 17 run 50012222978 on `cf3be2e8a5b7`: type-check, save migration/corruption recovery tests, web build, Android-only offline sync, Firebase-absence scan, Android unit tests, release lint, debug/release APK+AAB builds, ephemeral signer verification, 16 KB checks and merged-manifest no-INTERNET validation). CI artifacts are signed with an ephemeral key and are **NOT FOR PLAY**; the production-key upload workflow must create a separate candidate.

```bash
npm ci
npm run android:sync        # vite build --mode android (Firebase stubbed out) + cap sync android
cd android
./gradlew :app:bundleRelease   # signed AAB (configure signing first, below)
./gradlew :app:assembleDebug   # debug APK for device testing
```
- applicationId: `com.phatass.usacommander` — **confirm before first upload; it can never change.**
- minSdk 24, compile/targetSdk 36 (Capacitor 8.6 / AGP 8.13). CI now inspects native `.so` ELF segments in both AAB and APK and uses Android `zipalign -c -P 16` on the APK; no native libraries are currently expected, but the gate protects future dependency changes.
- versionCode 1, versionName 1.0. Bump versionCode for every upload.
- **Stale tracked binaries at the repo root:** `usa-commander-debug.apk`, `usa-commander-debug.aab`, `usa-commander-source.zip` and the other root `*.zip` handoff archives date from Dec 9, 2026 or earlier and do not reflect current main. Never upload them to Play or treat them as current builds. Removing them (and any history rewrite) is an owner decision; new root archives are git-ignored so the pile does not grow.
- Release build uses R8 (`minifyEnabled true` + `shrinkResources true`, enabled 2026-12-09) — device-QA the **release** build (launch, splash, deploy, jeep model, victory fanfare), not just debug, before upload.

## Signing and production upload candidate

The Gradle release build reads the owner-provided environment variables
`KEYSTORE_PATH`, `STORE_PASSWORD`, `KEY_ALIAS`, and `KEY_PASSWORD`.
If any is absent, the release AAB remains unsigned. The manual
`.github/workflows/android-play-upload.yml` workflow requires the five
`USA_COMMANDER_UPLOAD_*` secrets documented in `SIGNING-CUSTODY.md`,
restores the owner-provided keystore on its ephemeral runner, builds the
release AAB/APK, and verifies the certificate fingerprint. It creates an
artifact only; it does not publish to Google Play.

Never commit a keystore or password. If this package already exists in
Play Console, use the existing upload key or complete the official upload
key reset process; do not replace it casually. The exact SHA-256 fingerprint
must be recorded in the GitHub Actions secret before the workflow can pass.


## Play Console checklist
- [ ] Confirm applicationId + app name availability; create app (Game, free).
- [x] Privacy policy hosted: https://mindoblivion.github.io/game-privacy/usa-commander/ (developer Phatass, contact phatass731@gmail.com, effective 2026-12-08; verified live 2026-12-11 and mirrored in PRIVACY.md). Enter that URL in Console.
- [ ] Data Safety: **No data collected or shared** (Android build — no INTERNET permission, Firebase stubbed out, no analytics/ads SDKs). No account creation, so no account-deletion URL applies; in-game Settings > Compliance & Legal > Reset Data erases the local save (incl. medals/settings), and uninstall/clear-storage also works.
- [ ] Content rating (IARC): cartoon/fantasy violence, war/military theme, no blood/gore, no sexual content, no gambling, no profanity, no user interaction (Android), no location sharing, no digital purchases. Expect Teen / PEGI 12-ish; answer honestly and accept the result. Not Designed for Families; target age 13+ (art style is chibi — do not market to children).
- [ ] Ads declaration: No ads. Government app: No. Financial features: None. Health: None.
- [ ] Store listing: see `STORE_LISTING.md` in this repository; icon 512×512 + feature graphic 1024×500 provided; add real device screenshots (min 2, landscape 16:9 recommended).
- [ ] Closed testing: personal developer accounts need 12+ testers opted in for 14 continuous days before production access (check current Console requirement for this account).
- [ ] Device QA before upload: follow `DEVICE-ACCEPTANCE.md` for first-run How to Play, deploy/drive/ram/strike/air support, hull damage/redeploy, pause, mission victory, save persistence, offline mode, settings reset, phone/tablet layout and low-end performance.

## Known blockers before production
1. **Licenses: cleared under Walter's 2026-12-09 ruling** — original assets (2026-12-08); ISC + 0BSD approved for shipped code (lucide-react, canvas-confetti, tslib); MPL-2.0 approved build-tools only (lightningcss via Tailwind, does not ship). Only residual: BlueOak-1.0.0 / Unlicense / CC-BY caniuse-lite in dev-only tooling, outside the approved list but never shipped — flagged in LICENSES.md for Walter's awareness, not a submission blocker unless he rules otherwise. Firebase SDK does not ship in the Android build; its deps remain in the lockfile for web.
2. Signing key + Play Console steps (director).
3. Real device screenshots + device QA verdict (Walter).
4. ~~Privacy policy hosting~~ — live (see checklist); just paste the URL into Console.

## Console declarations (2026-12-11 policy pass)
- Ads: **No**. In-app purchases: **No** (War Chest is fictional currency
  earned in gameplay; no billing code or deps). Government app: **No**.
  Financial/health features: **None**.
- Target audience: **13+ only, NOT Designed for Families** (stylized war
  violence; do not select under-13 groups).
- Data Safety: no data collected/shared; no account creation; no
  account-deletion URL (no accounts); encryption in transit N/A (offline).
- Permissions: none declared (only the auto-generated
  `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` in the merged manifest).
- targetSdk/compileSdk 36, minSdk 24; no native `.so` libraries, so 16 KB
  page-size alignment is moot — re-verify on the final signed AAB.
- Randomized rewards: no paid randomized items. Blueprint fragments are
  earned free from Intel Crates, 1 per crate, equal chance among unfinished
  blueprints — disclosed in the Hangar Blueprint tab. No gambling or
  simulated-gambling mechanics.
