// The one shared AudioContext for the whole app (synth output and microphone input).
//
// Browsers only let audio start from a user gesture: call resumeAudio() from a click/tap handler before
// the first sound or before starting the microphone. Everything else can call getAudioContext() freely.

let ctx = null;

/** True when this browser has the Web Audio API at all. */
export function audioSupported() {
  return typeof globalThis !== 'undefined' && !!(globalThis.AudioContext || globalThis.webkitAudioContext);
}

/** The lazily created, shared AudioContext. Throws a readable Error where Web Audio does not exist. */
export function getAudioContext() {
  if (ctx && ctx.state !== 'closed') return ctx;
  const Ctor = typeof globalThis !== 'undefined' ? globalThis.AudioContext || globalThis.webkitAudioContext : null;
  if (!Ctor) throw new Error('This browser cannot play or record audio (the Web Audio API is missing).');
  try {
    // 'interactive' asks for the smallest output delay the device can manage, which keeps the guide sound
    // and the metronome tight against what the player hears.
    ctx = new Ctor({ latencyHint: 'interactive' });
  } catch {
    ctx = new Ctor();
  }
  return ctx;
}

/**
 * Make sure audio is running. Call from a user gesture (click, tap, key press). Safe to call repeatedly.
 * Resolves with the context; resolves (rather than rejects) even if the browser keeps the context
 * suspended, so callers can check `context.state` and prompt for another tap.
 */
export async function resumeAudio() {
  const c = getAudioContext();
  if (c.state !== 'running' && typeof c.resume === 'function') {
    try {
      await c.resume();
    } catch {
      // Not allowed yet (no user gesture). The next gesture-driven call will succeed.
    }
  }
  return c;
}

/** Seconds of delay between scheduling a sound and hearing it, as far as the browser can tell. */
export function outputLatency() {
  if (!ctx) return 0;
  const base = Number.isFinite(ctx.baseLatency) ? ctx.baseLatency : 0;
  const out = Number.isFinite(ctx.outputLatency) ? ctx.outputLatency : 0;
  return base + out;
}
