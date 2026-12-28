// views/settings.js — preferences: handedness, sound, microphone and timing calibration, tuning reference,
// daily goal, unlocking lessons, backup (export / import / reset) and the offline copy of the app.

import { el, clear, toast, openModal } from '../core/dom.js';
import store from '../core/store.js';
import { PLAN_LENGTHS, planLength } from '../core/plan.js';
import { mic } from '../audio/mic.js';
import { synth } from '../audio/synth.js';
import { resumeAudio, getAudioContext, outputLatency } from '../audio/context.js';
import { createListener } from '../audio/listener.js';
import { ensureShellStyles, ui, safely } from './shell-common.js';

const settings = () => store.get().settings;
const set = (key, value) => store.update((s) => { s.settings[key] = value; });

function switchRow(title, sub, key, { onChange } = {}) {
  const input = el('input', { type: 'checkbox', checked: Boolean(settings()[key]), 'aria-label': title, onChange: () => {
    set(key, input.checked);
    if (onChange) onChange(input.checked);
  } });
  return el('label', { class: 'list-item', dataset: { setting: key } },
    el('span', { class: 'list-item-main' }, el('span', { class: 'list-item-title' }, title), sub ? el('span', { class: 'list-item-sub' }, sub) : null),
    el('span', { class: 'list-item-end' }, el('span', { class: 'switch' }, input, el('span', { class: 'switch-track' }))));
}

function fieldRow(title, sub, ...controls) {
  return el('div', { class: 'sh-field-row' },
    el('div', {}, el('div', { class: 'list-item-title' }, title), sub ? el('div', { class: 'list-item-sub' }, sub) : null),
    ...controls);
}

function group(title, ...rows) {
  return el('section', { class: 'section' }, el('h2', { class: 'section-title' }, title), el('div', { class: 'list' }, rows));
}

/**
 * Timing calibration. The app plays ten clicks and listens for each one coming back through the microphone
 * (or for the learner clapping along when headphones are in use). The middle value of the delays is the total
 * round trip (speaker + microphone). The play-along (game/session.js) and the trainers already allow for the
 * speaker half themselves, using the delay the browser reports, so only the remainder — the microphone's
 * share — is saved as `latencyMs`.
 */
function calibrationPanel(onSaved) {
  const CLICKS = 10;
  const GAP = 0.6;
  const dots = Array.from({ length: CLICKS }, () => el('span', { class: 'sh-calib-dot' }));
  const status = el('p', { class: 'text-dim', role: 'status' }, 'Not measured yet.');
  let listener = null;
  let running = false;
  const timers = [];

  const stop = () => {
    running = false;
    while (timers.length) clearTimeout(timers.pop());
    if (listener) safely(() => listener.stop());
    listener = null;
    safely(() => synth.stopAll());
    button.textContent = 'Measure the delay';
    button.disabled = false;
  };

  const run = async () => {
    if (running) return stop();
    dots.forEach((d) => { d.className = 'sh-calib-dot'; });
    listener = createListener();
    try {
      await resumeAudio();
      await listener.start();
    } catch (err) {
      status.textContent = err && err.message ? err.message : 'The microphone could not be started.';
      listener = null;
      return undefined;
    }
    running = true;
    button.textContent = 'Cancel';
    status.textContent = 'Listening for the clicks… On speakers: keep the room quiet and let the microphone hear them. On headphones or a Bluetooth speaker: clap, or tap the top of the guitar, exactly on each click you hear.';
    const ctx = getAudioContext();
    const applied = (Number(settings().latencyMs) || 0) / 1000; // listener times already have this subtracted
    const first = ctx.currentTime + 0.8;
    const times = Array.from({ length: CLICKS }, (_, i) => first + i * GAP);
    const delays = new Array(CLICKS).fill(null);
    times.forEach((t, i) => {
      synth.click(t, false);
      timers.push(setTimeout(() => {
        dots.forEach((d) => d.classList.remove('is-now'));
        if (running) dots[i].classList.add('is-now');
      }, Math.max(0, (t - ctx.currentTime) * 1000)));
    });
    const off = listener.on('onset', ({ time }) => {
      const raw = time + applied;
      for (let i = 0; i < CLICKS; i++) {
        const delay = raw - times[i];
        if (delay >= -0.02 && delay < 0.42 && delays[i] === null) {
          delays[i] = Math.max(0, delay);
          dots[i].classList.add('is-heard');
          break;
        }
      }
    });
    timers.push(setTimeout(() => {
      off();
      dots.forEach((d, i) => {
        d.classList.remove('is-now');
        if (delays[i] === null) d.classList.add('is-missed');
      });
      const heard = delays.filter((d) => d !== null).sort((a, b) => a - b);
      stop();
      if (heard.length < 5) {
        status.textContent = `Only ${heard.length} of ${CLICKS} clicks were heard, which is not enough to be sure. Turn the volume up and hold the device still, or clap on each click, then try again. Nothing was changed.`;
        return;
      }
      const median = heard[Math.floor(heard.length / 2)];
      const spread = heard[heard.length - 1] - heard[0];
      const ms = Math.max(0, Math.min(400, Math.round((median - outputLatency()) * 1000)));
      set('latencyMs', ms);
      status.textContent = `Measured ${ms} ms from ${heard.length} clicks${spread > 0.12 ? ' (the readings varied quite a lot, so consider measuring again)' : ''}. Saved.`;
      onSaved(ms);
      toast(`Timing delay set to ${ms} ms.`, 'success');
    }, (first - ctx.currentTime + CLICKS * GAP + 0.3) * 1000));
    return undefined;
  };

  const button = el('button', { type: 'button', class: 'btn btn--secondary', onClick: run }, 'Measure the delay');
  return { node: el('div', { class: 'stack stack--sm' }, el('div', { class: 'cluster' }, button, el('div', { class: 'sh-calib-dots', 'aria-hidden': 'true' }, dots)), status), stop };
}

export default {
  id: 'settings',
  title: 'Settings',

  mount(container) {
    ensureShellStyles();
    const cleanups = [];

    // --- Sound ---
    const volumeValue = el('span', { class: 'sh-range-value' }, `${Math.round(settings().volume * 100)}%`);
    const volume = el('input', { class: 'range', type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(settings().volume * 100)), 'aria-label': 'App volume',
      onInput: () => {
        const v = Number(volume.value) / 100;
        volumeValue.textContent = `${Math.round(v * 100)}%`;
        set('volume', v);
        safely(() => synth.setVolume(v));
      } });
    const testSound = el('button', { type: 'button', class: 'btn btn--secondary', onClick: async () => {
      await resumeAudio();
      synth.strum('G', 'D', getAudioContext().currentTime + 0.05, { gain: 0.55 });
    } }, 'Play a test chord');

    // --- Microphone ---
    const deviceSelect = el('select', { class: 'select', 'aria-label': 'Microphone', onChange: () => {
      set('micDeviceId', deviceSelect.value || null);
      toast('Microphone choice saved. It is used the next time listening starts.', 'success');
    } });
    const deviceHint = el('p', { class: 'hint' });
    async function fillDevices() {
      const devices = await mic.listDevices();
      const current = settings().micDeviceId || '';
      clear(deviceSelect).append(el('option', { value: '' }, 'Default microphone'),
        ...devices.filter((d) => d.deviceId && d.deviceId !== 'default').map((d) => el('option', { value: d.deviceId, selected: d.deviceId === current }, d.label)));
      deviceSelect.value = devices.some((d) => d.deviceId === current) ? current : '';
      const unnamed = devices.length > 0 && devices.every((d) => /^Microphone \d+$/.test(d.label));
      deviceHint.textContent = devices.length === 0
        ? 'No microphone was found, or this browser does not let the app list them.'
        : unnamed ? 'Names appear once you have allowed microphone access.' : 'Choose the microphone closest to your guitar. A phone or laptop microphone works well.';
      allowBtn.classList.toggle('hidden', !(unnamed || devices.length === 0));
    }
    const allowBtn = el('button', { type: 'button', class: 'btn btn--secondary hidden', onClick: async () => {
      try {
        await resumeAudio();
        await mic.acquire(settings().micDeviceId);
        await fillDevices();
        mic.release();
        toast('Microphone access allowed.', 'success');
      } catch (err) {
        toast(err && err.message ? err.message : 'The microphone could not be started.', 'error', { duration: 6000 });
      }
    } }, 'Allow microphone access');
    fillDevices();

    const latencyValue = el('span', { class: 'sh-range-value' }, `${settings().latencyMs} ms`);
    const latency = el('input', { class: 'range', type: 'range', min: '0', max: '400', step: '5', value: String(settings().latencyMs), 'aria-label': 'Timing delay in milliseconds',
      onInput: () => {
        latencyValue.textContent = `${latency.value} ms`;
        set('latencyMs', Number(latency.value));
      } });
    const calibration = calibrationPanel((ms) => {
      latency.value = String(ms);
      latencyValue.textContent = `${ms} ms`;
    });
    cleanups.push(calibration.stop);

    // --- Tuning reference ---
    const a4Value = el('span', { class: 'sh-range-value' }, `${settings().a4} Hz`);
    const a4 = el('input', { class: 'range', type: 'range', min: '430', max: '450', step: '1', value: String(settings().a4), 'aria-label': 'Tuning reference: frequency of A in hertz',
      onInput: () => {
        a4Value.textContent = `${a4.value} Hz`;
        set('a4', Number(a4.value));
      } });
    const a4Reset = el('button', { type: 'button', class: 'btn btn--ghost', onClick: () => {
      a4.value = '440';
      a4Value.textContent = '440 Hz';
      set('a4', 440);
    } }, 'Back to 440');

    // --- Daily goal ---
    const goal = el('div', { class: 'segmented sh-seg', role: 'group', 'aria-label': 'Daily practice goal' });
    const goalButtons = PLAN_LENGTHS.map((m) => el('button', { type: 'button', class: 'segmented-option', 'aria-pressed': String(planLength(settings().dailyMinutes) === m), onClick: () => {
      set('dailyMinutes', m);
      goalButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(PLAN_LENGTHS[i] === m)));
    } }, `${m} minutes`));
    goal.append(...goalButtons);

    // --- Backup ---
    const download = () => {
      const text = store.exportJSON();
      try {
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        const link = el('a', { href: url, download: `guitar-teacher-backup-${new Date().toISOString().slice(0, 10)}.json` });
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        toast('Backup file saved to your downloads.', 'success');
      } catch {
        showExportText(text);
      }
    };
    const showExportText = (text = store.exportJSON()) => {
      const area = el('textarea', { class: 'textarea', rows: '10', readonly: true, 'aria-label': 'Backup text' }, text);
      openModal({
        title: 'Your backup',
        content: el('div', { class: 'stack stack--sm' }, el('p', { class: 'text-dim text-sm' }, 'Copy all of this text and keep it somewhere safe (a note or an email to yourself).'), area),
        actions: [
          { label: 'Copy', kind: 'primary', onClick: () => {
            area.select();
            const done = () => toast('Backup copied.', 'success');
            if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => toast('Select the text and copy it by hand.', 'warn'));
            else if (safely(() => document.execCommand('copy'))) done();
            return false;
          } },
          { label: 'Close' },
        ],
      });
    };
    const importData = () => {
      const area = el('textarea', { class: 'textarea', rows: '8', placeholder: 'Paste a backup here', 'aria-label': 'Backup text to restore' });
      const file = el('input', { type: 'file', accept: '.json,application/json,text/plain', class: 'input', 'aria-label': 'Or choose a backup file', onChange: async () => {
        const f = file.files && file.files[0];
        if (f) area.value = await f.text();
      } });
      const error = el('p', { class: 'text-err', role: 'alert' });
      openModal({
        title: 'Restore a backup',
        content: el('div', { class: 'stack stack--sm' },
          el('p', { class: 'text-dim text-sm' }, 'Restoring replaces everything on this device (progress, settings and your own songs) with the backup.'),
          file, area, error),
        actions: [
          { label: 'Cancel' },
          { label: 'Restore', kind: 'primary', onClick: () => {
            if (!area.value.trim()) {
              error.textContent = 'Paste a backup or choose a backup file first.';
              return false;
            }
            try {
              store.importJSON(area.value);
            } catch (err) {
              error.textContent = err.message;
              return false;
            }
            safely(() => synth.setVolume(settings().volume));
            toast('Backup restored.', 'success');
            setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 0);
            return true;
          } },
        ],
      });
    };
    const resetAll = () => {
      openModal({
        title: 'Erase all progress?',
        content: el('div', { class: 'stack stack--sm' },
          el('p', {}, 'This removes your lessons, stars, streak, badges, settings and your own songs from this device. It cannot be undone.'),
          el('p', { class: 'text-dim text-sm' }, 'Save a backup first if you might want any of it back.')),
        actions: [
          { label: 'Keep my progress' },
          { label: 'Erase everything', kind: 'danger', onClick: () => {
            store.reset();
            ui.clear();
            safely(() => localStorage.removeItem('kg.player.v1')); // the player's own remembered mode and headphones choice
            safely(() => synth.setVolume(settings().volume));
            toast('Everything was erased. Welcome back to the start.', 'info');
            location.hash = '#/home';
          } },
        ],
      });
    };

    // --- Offline copy ---
    const offlineStatus = el('span', { class: 'list-item-sub' }, 'Checking…');
    const updateBtn = el('button', { type: 'button', class: 'btn btn--secondary', onClick: checkForUpdate }, 'Check for updates');
    async function describeOffline() {
      if (!('serviceWorker' in navigator)) {
        offlineStatus.textContent = 'This browser cannot keep an offline copy. The app needs a connection each time it opens.';
        updateBtn.classList.add('hidden');
        return null;
      }
      const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
      if (!reg) {
        offlineStatus.textContent = 'No offline copy yet. It is saved automatically when the app is opened from a secure (https) address.';
        updateBtn.classList.add('hidden');
        return null;
      }
      offlineStatus.textContent = reg.waiting
        ? 'A newer version has been downloaded. Update to switch to it.'
        : navigator.serviceWorker.controller ? 'Saved on this device. The app opens without an internet connection.' : 'Saving the app for offline use…';
      if (reg.waiting) updateBtn.textContent = 'Update now';
      return reg;
    }
    async function checkForUpdate() {
      const reg = await describeOffline();
      if (!reg) return;
      if (reg.waiting) {
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        return;
      }
      updateBtn.disabled = true;
      try {
        await reg.update();
        await new Promise((resolve) => setTimeout(resolve, 1500));
        const after = await describeOffline();
        if (after && !after.waiting && !after.installing) toast('You have the latest version.', 'success');
        else if (after && after.installing) toast('Downloading a newer version…', 'info');
      } catch {
        toast('Could not check for updates. Are you online?', 'warn');
      }
      updateBtn.disabled = false;
    }
    describeOffline();

    container.append(
      el('header', { class: 'page-header' },
        el('h1', { class: 'page-title' }, 'Settings'),
        el('p', { class: 'page-subtitle' }, 'Changes are saved straight away, on this device.')),

      group('Playing',
        switchRow('Left-handed guitar', 'Turns chord boxes, the fretboard and the play-along around for a left-handed player.', 'leftHanded'),
        fieldRow('Daily practice goal', "Sets the length of today's plan on the Home screen.", goal),
        switchRow('Unlock all lessons', 'Open every lesson now instead of one at a time. Useful if you already play a little.', 'unlockAll')),

      group('Sound',
        fieldRow('App volume', 'Guide notes, strums and the metronome click.', el('div', { class: 'sh-range-row' }, volume, volumeValue), el('div', { class: 'cluster' }, testSound)),
        switchRow('Guide sound', 'Hear each note or strum played for you during exercises and songs.', 'guideSound'),
        switchRow('Metronome click', 'A click on every beat while you play along.', 'metronome'),
        fieldRow('Tuning reference (A)', 'Leave this at 440 Hz unless you play with an instrument that is tuned differently.', el('div', { class: 'sh-range-row' }, a4, a4Value), el('div', { class: 'cluster' }, a4Reset))),

      group('Microphone and timing',
        fieldRow('Microphone', null, deviceSelect, deviceHint, el('div', { class: 'cluster' }, allowBtn)),
        fieldRow('Timing delay',
          'Sound takes a moment to leave the speaker and to come back through the microphone. If the play-along calls your notes late even when you are on the beat, measure this once. Bluetooth headphones add a large delay; wired ones or the speaker work best.',
          calibration.node,
          el('div', { class: 'sh-range-row' }, latency, latencyValue),
          el('p', { class: 'hint' }, 'You can also set it by hand: raise it if correct playing is judged "late", lower it if it is judged "early".'))),

      group('Comfort',
        switchRow('Reduce motion', 'Switches off decorative animation. The play-along still moves, because that is how it shows the music.', 'reducedMotion')),

      group('Your data',
        el('div', { class: 'sh-field-row' },
          el('div', {}, el('div', { class: 'list-item-title' }, 'Backup'), el('div', { class: 'list-item-sub' }, 'Progress is stored only in this browser. Save a backup now and then, and to move to another device.')),
          el('div', { class: 'cluster' },
            el('button', { type: 'button', class: 'btn btn--secondary', onClick: download }, 'Save a backup file'),
            el('button', { type: 'button', class: 'btn btn--secondary', onClick: () => showExportText() }, 'Show backup as text'),
            el('button', { type: 'button', class: 'btn btn--secondary', onClick: importData }, 'Restore a backup'))),
        el('div', { class: 'sh-field-row' },
          el('div', {}, el('div', { class: 'list-item-title' }, 'Start again'), el('div', { class: 'list-item-sub' }, 'Erase all progress and settings on this device.')),
          el('div', { class: 'cluster' }, el('button', { type: 'button', class: 'btn btn--danger', onClick: resetAll }, 'Erase all progress')))),

      group('About',
        el('div', { class: 'sh-field-row' },
          el('div', {}, el('div', { class: 'list-item-title' }, 'Offline use'), offlineStatus),
          el('div', { class: 'cluster' }, updateBtn)),
        el('div', { class: 'sh-field-row' },
          el('div', {}, el('div', { class: 'list-item-title' }, 'What the listening can and cannot do'),
            el('div', { class: 'list-item-sub' }, 'Single notes are recognised reliably. Chords are a good estimate, and hints about a quiet string are just that: hints. The app hears when you strum but not which way your hand moved. Sound is analysed on this device and is never recorded or sent anywhere.'))),
        el('a', { class: 'list-item', href: '#/reference' },
          el('span', { class: 'list-item-main' }, el('span', { class: 'list-item-title' }, 'Handbook'), el('span', { class: 'list-item-sub' }, 'Help with the app, your guitar and practice.')),
          el('span', { class: 'list-item-end', 'aria-hidden': 'true' }, '›'))),
    );

    return () => {
      for (const fn of cleanups) safely(fn);
    };
  },
};
