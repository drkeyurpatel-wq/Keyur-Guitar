// Microphone input.
//
// The browser's voice processing (echo cancellation, noise suppression, automatic gain) is switched OFF:
// it is built for speech and it mangles a guitar — sustained notes get "suppressed" as noise and the gain
// pumps after every strum. The raw signal is what the pitch and chord analysis need.
//
// The microphone is never routed to the speakers. Samples are read from an AnalyserNode that keeps the most
// recent ~0.7 s of audio.

import { getAudioContext, resumeAudio } from './context.js';

const HISTORY = 32768; // samples kept by the analyser (its maximum)

let stream = null;
let grantedThisVisit = false; // the learner has already allowed the microphone since the page was opened
let source = null;
let analyser = null;
let scratch = null;
let currentDeviceId = null;
let starting = null; // in-flight start() promise, so parallel callers share one permission prompt
let holders = 0; // listeners sharing the microphone through acquire()/release()
let direct = false; // someone called start() themselves and has not called stop() yet

/** Turn a getUserMedia failure into an Error a beginner can act on. `code` is machine readable. */
function describeError(err) {
  const name = err && err.name ? err.name : '';
  let message;
  let code;
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
    code = 'denied';
    message =
      'Microphone access was blocked. Allow the microphone for this site in your browser settings, then try again.';
  } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    code = 'no-device';
    message = 'No microphone was found. Plug one in or check that your device has a working microphone.';
  } else if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    code = 'busy';
    message = 'The microphone could not be started. Another app may be using it — close that app and try again.';
  } else {
    code = 'failed';
    message = `The microphone could not be started${err && err.message ? ` (${err.message})` : ''}.`;
  }
  const out = new Error(message);
  out.code = code;
  out.cause = err;
  return out;
}

function supportError() {
  const insecure = typeof globalThis.isSecureContext === 'boolean' && !globalThis.isSecureContext;
  const err = new Error(
    insecure
      ? 'The microphone only works on a secure page. Open the app over https (or on localhost).'
      : 'This browser does not support microphone input.'
  );
  err.code = insecure ? 'insecure' : 'unsupported';
  return err;
}

function teardown() {
  if (source) {
    try {
      source.disconnect();
    } catch {
      // already disconnected
    }
  }
  if (stream) {
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch {
        // already stopped
      }
    }
  }
  stream = null;
  source = null;
  analyser = null;
  currentDeviceId = null;
}

async function open(deviceId) {
  const media = globalThis.navigator && globalThis.navigator.mediaDevices;
  if (!media || typeof media.getUserMedia !== 'function') throw supportError();

  let ctx;
  try {
    ctx = await resumeAudio();
  } catch (err) {
    const out = new Error(err && err.message ? err.message : 'Audio is not available in this browser.');
    out.code = 'unsupported';
    throw out;
  }

  const audio = {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    channelCount: 1,
  };
  if (deviceId) audio.deviceId = { exact: deviceId };

  let media_stream;
  try {
    media_stream = await media.getUserMedia({ audio, video: false });
  } catch (err) {
    // A remembered device that has since been unplugged should not lock the learner out: fall back to
    // whatever microphone the browser picks.
    if (deviceId && err && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) {
      try {
        delete audio.deviceId;
        media_stream = await media.getUserMedia({ audio, video: false });
      } catch (err2) {
        throw describeError(err2);
      }
    } else {
      throw describeError(err);
    }
  }

  teardown();
  stream = media_stream;
  grantedThisVisit = true;
  try {
    source = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = HISTORY;
    analyser.smoothingTimeConstant = 0;
    source.connect(analyser); // deliberately not connected to ctx.destination
  } catch (err) {
    teardown();
    throw describeError(err);
  }
  if (!scratch) scratch = new Float32Array(HISTORY);
  const track = stream.getAudioTracks()[0];
  const settings = track && typeof track.getSettings === 'function' ? track.getSettings() : {};
  currentDeviceId = settings.deviceId || deviceId || null;
  if (track) {
    // Unplugging the microphone ends the track; drop our references so `active` tells the truth.
    track.addEventListener('ended', () => {
      if (stream === media_stream) teardown();
    });
  }
}

async function ensureStarted(deviceId) {
  if (starting) {
    try {
      await starting;
    } catch {
      // the earlier attempt failed; try again below
    }
  }
  if (mic.active && (!deviceId || deviceId === currentDeviceId)) {
    await resumeAudio();
    return;
  }
  starting = open(deviceId || null);
  try {
    await starting;
  } finally {
    starting = null;
  }
}

export const mic = {
  /** The live MediaStream, or null. Only for a recording the learner asks for (the record-and-compare step). */
  get stream() {
    return stream;
  },
  /** True once the microphone has been allowed during this visit (so starting it again needs no prompt). */
  get granted() {
    return grantedThisVisit;
  },

  /**
   * Ask for the microphone and start capturing. Call from a user gesture the first time.
   * Resolves when samples are flowing; rejects with an Error whose message can be shown to the learner
   * and whose `code` is one of 'denied' | 'no-device' | 'busy' | 'insecure' | 'unsupported' | 'failed'.
   * Calling it again while active is a no-op, unless a different deviceId is given (then it switches).
   */
  async start(deviceId = null) {
    await ensureStarted(deviceId);
    direct = true;
  },

  /** Stop capturing and release the microphone (the browser's recording indicator goes off). */
  stop() {
    holders = 0;
    direct = false;
    teardown();
  },

  /**
   * Shared use: several listeners may hold the microphone at once. acquire() starts it if needed; the
   * microphone is released when the last holder calls release() — unless someone also called start()
   * directly, in which case it stays on until stop(). (stop() always releases it for everybody.)
   */
  async acquire(deviceId = null) {
    // Counted from the moment of asking, not from when the microphone opens: otherwise a holder that gives
    // up while two are waiting for the same permission prompt would switch it off under the other one.
    holders++;
    try {
      await ensureStarted(deviceId);
    } catch (err) {
      if (holders > 0) holders--;
      throw err;
    }
  },
  release() {
    if (holders > 0) holders--;
    if (holders === 0 && !direct) teardown();
  },

  get active() {
    if (!stream || !analyser) return false;
    const track = stream.getAudioTracks()[0];
    return !!track && track.readyState === 'live';
  },

  /** Sample rate of the captured audio (the AudioContext's rate), or 0 before the first start. */
  get sampleRate() {
    try {
      return getAudioContext().sampleRate;
    } catch {
      return 0;
    }
  },

  /** deviceId of the microphone in use, or null. */
  get deviceId() {
    return currentDeviceId;
  },

  /** How many of the most recent samples can be read at once. */
  get historyLength() {
    return HISTORY;
  },

  /**
   * Fill `out` with the most recent out.length samples (oldest first, newest last). Up to 32768 samples.
   * Returns true when real samples were written, false (and zeros) when the microphone is not active.
   */
  getTimeData(out) {
    if (!out || out.length === 0) return false;
    if (!this.active) {
      out.fill(0);
      return false;
    }
    analyser.getFloatTimeDomainData(scratch);
    if (out.length >= HISTORY) {
      out.fill(0, 0, out.length - HISTORY);
      out.set(scratch, out.length - HISTORY);
    } else {
      out.set(scratch.subarray(HISTORY - out.length));
    }
    return true;
  },

  /** Current input level: RMS of the last ~45 ms, 0..1 (normal playing reads roughly 0.02–0.3). */
  level() {
    if (!this.active) return 0;
    analyser.getFloatTimeDomainData(scratch);
    const n = 2048;
    let sum = 0;
    for (let i = HISTORY - n; i < HISTORY; i++) sum += scratch[i] * scratch[i];
    return Math.min(1, Math.sqrt(sum / n));
  },

  /**
   * Available microphones: [{ deviceId, label }]. Labels are only filled in once permission has been
   * granted; before that browsers return blank labels, which are replaced by "Microphone 1", "Microphone 2"…
   * Never throws: returns [] where device listing is unavailable.
   */
  async listDevices() {
    const media = globalThis.navigator && globalThis.navigator.mediaDevices;
    if (!media || typeof media.enumerateDevices !== 'function') return [];
    try {
      const devices = await media.enumerateDevices();
      let n = 0;
      return devices
        .filter((d) => d.kind === 'audioinput')
        .map((d) => {
          n++;
          return { deviceId: d.deviceId, label: d.label || `Microphone ${n}` };
        });
    } catch {
      return [];
    }
  },
};
