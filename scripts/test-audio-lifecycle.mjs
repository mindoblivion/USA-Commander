import test from "node:test";
import assert from "node:assert/strict";
import { attachAudioLifecycle } from "../src/audio/audioLifecycle.js";
import { normalizeAudioVolume } from "../src/audio/audioUtils.js";

function target() {
  const listeners = new Map();
  return {
    addEventListener(name, fn) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(fn);
    },
    removeEventListener(name, fn) { listeners.get(name)?.delete(fn); },
    dispatch(name) { for (const fn of listeners.get(name) || []) fn(); },
    count(name) { return listeners.get(name)?.size || 0; },
  };
}

test("background stops active audio once and foreground resumes the previous music", () => {
  const windowRef = target();
  const documentRef = target();
  documentRef.visibilityState = "visible";
  let musicActive = true;
  let stops = 0;
  let resumes = 0;
  const detach = attachAudioLifecycle({
    windowRef, documentRef,
    shouldResumeMusic: () => musicActive,
    stopAudio: () => { stops += 1; },
    resumeMusic: () => { resumes += 1; musicActive = true; },
  });

  documentRef.visibilityState = "hidden";
  documentRef.dispatch("visibilitychange");
  windowRef.dispatch("pagehide");
  assert.equal(stops, 1);
  assert.equal(resumes, 0);

  documentRef.visibilityState = "visible";
  documentRef.dispatch("visibilitychange");
  windowRef.dispatch("pageshow");
  assert.equal(resumes, 1);

  detach();
  assert.equal(documentRef.count("visibilitychange"), 0);
  assert.equal(windowRef.count("pagehide"), 0);
  assert.equal(windowRef.count("pageshow"), 0);
});

test("manual music stop while backgrounded cancels automatic resume", () => {
  const windowRef = target();
  const documentRef = target();
  documentRef.visibilityState = "visible";
  let musicActive = true;
  let resumes = 0;
  const detach = attachAudioLifecycle({
    windowRef, documentRef,
    shouldResumeMusic: () => musicActive,
    stopAudio: () => {},
    resumeMusic: () => { resumes += 1; },
  });

  documentRef.visibilityState = "hidden";
  documentRef.dispatch("visibilitychange");
  musicActive = false;
  documentRef.visibilityState = "visible";
  documentRef.dispatch("visibilitychange");

  assert.equal(resumes, 0);
  detach();
});

test("an app initialized while hidden resumes its requested music after becoming visible", () => {
  const windowRef = target();
  const documentRef = target();
  documentRef.visibilityState = "hidden";
  let musicRequested = true;
  let stops = 0;
  let resumes = 0;
  const detach = attachAudioLifecycle({
    windowRef, documentRef,
    shouldResumeMusic: () => musicRequested,
    stopAudio: () => { stops += 1; },
    resumeMusic: () => { resumes += 1; },
  });

  assert.equal(stops, 1);
  documentRef.visibilityState = "visible";
  documentRef.dispatch("visibilitychange");
  assert.equal(resumes, 1);
  detach();
});

test("foreground clears host background state even when music was manually stopped", () => {
  const windowRef = target();
  const documentRef = target();
  documentRef.visibilityState = "visible";
  let musicActive = true;
  let foregrounds = 0;
  let resumes = 0;
  const detach = attachAudioLifecycle({
    windowRef, documentRef,
    shouldResumeMusic: () => musicActive,
    stopAudio: () => {},
    onForeground: () => { foregrounds += 1; },
    resumeMusic: () => { resumes += 1; },
  });

  documentRef.visibilityState = "hidden";
  documentRef.dispatch("visibilitychange");
  musicActive = false;
  documentRef.visibilityState = "visible";
  documentRef.dispatch("visibilitychange");
  assert.equal(foregrounds, 1);
  assert.equal(resumes, 0);

  musicActive = true;
  documentRef.visibilityState = "hidden";
  documentRef.dispatch("visibilitychange");
  documentRef.visibilityState = "visible";
  documentRef.dispatch("visibilitychange");
  assert.equal(foregrounds, 2);
  assert.equal(resumes, 1);
  detach();
});

test("window blur stops music while visibility stays visible, and focus resumes it once", () => {
  const windowRef = target();
  const documentRef = target();
  documentRef.visibilityState = "visible";
  let musicActive = true;
  let stops = 0;
  let resumes = 0;
  const detach = attachAudioLifecycle({
    windowRef, documentRef,
    shouldResumeMusic: () => musicActive,
    stopAudio: () => { stops += 1; },
    onForeground: () => {},
    resumeMusic: () => { resumes += 1; },
  });

  windowRef.dispatch("blur");
  documentRef.dispatch("visibilitychange");
  windowRef.dispatch("pagehide");
  assert.equal(stops, 1);
  assert.equal(resumes, 0, "visible-state notifications must not undo a blur pause");

  windowRef.dispatch("focus");
  windowRef.dispatch("pageshow");
  assert.equal(resumes, 1);
  detach();
  assert.equal(windowRef.count("blur"), 0);
  assert.equal(windowRef.count("focus"), 0);
});

test("window focus while the document is hidden does not resume music", () => {
  const windowRef = target();
  const documentRef = target();
  documentRef.visibilityState = "visible";
  let resumes = 0;
  const detach = attachAudioLifecycle({
    windowRef, documentRef,
    shouldResumeMusic: () => true,
    stopAudio: () => {},
    resumeMusic: () => { resumes += 1; },
  });

  windowRef.dispatch("blur");
  documentRef.visibilityState = "hidden";
  documentRef.dispatch("visibilitychange");
  windowRef.dispatch("focus");
  windowRef.dispatch("pageshow");
  assert.equal(resumes, 0);

  documentRef.visibilityState = "visible";
  documentRef.dispatch("visibilitychange");
  assert.equal(resumes, 1);
  detach();
});

test("audio volume normalization clamps finite inputs and preserves safe values for NaN/Infinity", () => {
  assert.equal(normalizeAudioVolume(0.4, 0.8), 0.4);
  assert.equal(normalizeAudioVolume(-2, 0.8), 0);
  assert.equal(normalizeAudioVolume(3, 0.8), 1);
  assert.equal(normalizeAudioVolume(Number.NaN, 0.35), 0.35);
  assert.equal(normalizeAudioVolume(Number.POSITIVE_INFINITY, 0.2), 0.2);
  assert.equal(normalizeAudioVolume(Number.NEGATIVE_INFINITY, 0.6), 0.6);
});


test("live output gains use normalized values instead of raw NaN or Infinity inputs", async () => {
  const { getAudioOutputGains } = await import("../src/audio/audioUtils.js");
  assert.deepEqual(getAudioOutputGains(Number.NaN, Number.NEGATIVE_INFINITY, false, false, 0.35, 0.2), {
    master: 0.35, sfx: 0.2, normalizedMaster: 0.35, normalizedSfx: 0.2,
  });
  assert.deepEqual(getAudioOutputGains(3, -2, false, false), {
    master: 1, sfx: 0, normalizedMaster: 1, normalizedSfx: 0,
  });
  assert.deepEqual(getAudioOutputGains(0.8, 0.6, true, false), {
    master: 0, sfx: 0.6, normalizedMaster: 0.8, normalizedSfx: 0.6,
  });
  assert.deepEqual(getAudioOutputGains(0.8, 0.6, false, true), {
    master: 0, sfx: 0, normalizedMaster: 0.8, normalizedSfx: 0.6,
  });
});
