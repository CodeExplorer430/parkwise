/**
 * Zero-dependency Web Audio POS sound synthesizer for ParkWise gate operations.
 * Respects user mute preference in localStorage and degrades gracefully in headless browsers.
 */

const SOUND_KEY = "parkwise_sound_enabled_v1";
let sharedCtx: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  try {
    const val = localStorage.getItem(SOUND_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? "true" : "false");
    window.dispatchEvent(new Event("parkwise-sound-changed"));
  } catch {
    // ignore storage errors
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined" || !isSoundEnabled()) return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  durationSec: number,
  startOffsetSec = 0,
  type: OscillatorType = "sine",
  gainPeak = 0.08
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + startOffsetSec;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // ignore audio playback restrictions
  }
}

/** Crisp dual-tone handheld scanner confirmation beep */
export function playScanSuccess(): void {
  playTone(1760, 0.07, 0, "triangle", 0.09);
  playTone(2349, 0.09, 0.075, "triangle", 0.09);
}

/** Soft ascending confirmation chime for Gate Time-In / Bay Reservation */
export function playCheckIn(): void {
  playTone(587.33, 0.09, 0, "sine", 0.07);
  playTone(880, 0.14, 0.09, "sine", 0.07);
}

/** Clean POS settlement register chime for Time-Out & Receipt */
export function playCheckout(): void {
  playTone(659.25, 0.08, 0, "sine", 0.07);
  playTone(987.77, 0.08, 0.08, "sine", 0.07);
  playTone(1318.51, 0.16, 0.16, "sine", 0.08);
}

/** Subtle simulated thermal paper feed click/whir */
export function playPrintFeed(): void {
  playTone(320, 0.04, 0, "square", 0.025);
  playTone(410, 0.04, 0.055, "square", 0.02);
  playTone(360, 0.05, 0.11, "square", 0.02);
}

/** Polite low double-pulse for errors or overstay warnings */
export function playAlert(): void {
  playTone(310, 0.11, 0, "sawtooth", 0.05);
  playTone(240, 0.15, 0.13, "sawtooth", 0.05);
}
