/* ────────────────────────────────────────────────
🎧 sound.js — Misty Horizon Sound Layer v2.5
────────────────────────────────────────────────────
Provides soft, ambient chime effects for actions.
──────────────────────────────────────────────────── */

let audioCache = {};

export function playSound(name = "soft-chime", volume = 0.25) {
  try {
    if (!audioCache[name]) {
      const audio = new Audio(`/sounds/${name}.mp3`);
      audio.volume = volume;
      audioCache[name] = audio;
    }

    const sound = audioCache[name].cloneNode();
    sound.volume = volume;
    sound.play().catch(() => {});
  } catch (err) {
    console.warn("🔇 Sound playback failed:", err);
  }
}
