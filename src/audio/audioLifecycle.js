/**
 * Stops audio when the host is backgrounded and resumes only music that was
 * intentionally active before the interruption. Manual stop/mute changes can
 * cancel the pending resume through shouldResumeMusic().
 */
export function attachAudioLifecycle({ windowRef, documentRef, shouldResumeMusic, stopAudio, resumeMusic }) {
  let backgrounded = false;
  let resumePending = false;

  const background = () => {
    if (backgrounded) return;
    backgrounded = true;
    resumePending = Boolean(shouldResumeMusic());
    stopAudio();
  };

  const foreground = () => {
    if (documentRef.visibilityState === "hidden" || !backgrounded) return;
    backgrounded = false;
    const shouldResume = resumePending && Boolean(shouldResumeMusic());
    resumePending = false;
    if (shouldResume) resumeMusic();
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
