/**
 * Stops audio when the host is backgrounded and resumes only music that was
 * intentionally active before the interruption. Manual stop/mute changes can
 * cancel the pending resume through shouldResumeMusic().
 */
export function attachAudioLifecycle({ windowRef, documentRef, shouldResumeMusic, stopAudio, resumeMusic, onForeground }) {
  let backgrounded = false;

  const background = () => {
    if (backgrounded) return;
    backgrounded = true;
    stopAudio();
  };

  const foreground = () => {
    if (documentRef.visibilityState === "hidden" || !backgrounded) return;
    backgrounded = false;
    onForeground?.();
    // Read the current intent, not only the state at background time: a track
    // may be selected while hidden, or explicitly stopped before foreground.
    if (shouldResumeMusic()) resumeMusic();
  };

  const handleVisibility = () => {
    if (documentRef.visibilityState === "hidden") background();
    else foreground();
  };

  documentRef.addEventListener("visibilitychange", handleVisibility);
  windowRef.addEventListener("pagehide", background);
  windowRef.addEventListener("pageshow", foreground);

  if (documentRef.visibilityState === "hidden") background();

  return () => {
    documentRef.removeEventListener("visibilitychange", handleVisibility);
    windowRef.removeEventListener("pagehide", background);
    windowRef.removeEventListener("pageshow", foreground);
  };
}
