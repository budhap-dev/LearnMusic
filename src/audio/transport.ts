// Only the clock of Tone.js. Importing 'tone' itself brings every instrument and effect, and
// makes an audio context at once, which holds up the page on a phone.
import 'tone/build/esm/core/clock/Transport.js';
import { Context } from 'tone/build/esm/core/context/Context.js';
import { getContext, setContext } from 'tone/build/esm/core/Global.js';
import { drumBar, type DrumId, type DrumSound } from '../music/drums.ts';
import { backInTime, beatAt, follow, type Following } from './follow.ts';
import { buffer, fade, heardNow, hush, mutedBuffer, noteBuffer, openOutput, output, play, ring } from './output.ts';
import { click, hat, kick, snare } from './tones.ts';
import { trackLength, type Track } from './track.ts';

export { heardNow };

// The only source of musical time in the app. Sounds are scheduled here, slightly
// ahead, on the audio clock. Diagrams ask `beatNow()` where the music is and draw that.

export type Status = 'stopped' | 'playing' | 'paused';

export interface TransportState {
  status: Status;
  bpm: number;
  /** Clicks on every beat. The count-in always clicks. */
  metronome: boolean;
  /** A drum beat under the music, after the count-in. */
  drums: DrumId;
}

const MIN_BPM = 30;
const MAX_BPM = 160;

const getTransport = () => getContext().transport;

let state: TransportState = { status: 'stopped', bpm: 60, metronome: true, drums: 'none' };
const listeners = new Set<() => void>();
const beatListeners = new Set<(beat: number, time: number) => void>();

let track: Track | undefined;
/** Whether the clock runs on the app's audio output yet. */
let ready = false;
let bus: GainNode | undefined;
/** While the music is a recording outside the app. Then nothing is scheduled or heard here. */
let following: Following | undefined;

function change(next: Partial<TransportState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export const getState = () => state;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Calls back as each beat is scheduled, with the moment it will be heard. Used by /lab. */
export function onBeatScheduled(listener: (beat: number, time: number) => void) {
  beatListeners.add(listener);
  return () => void beatListeners.delete(listener);
}

/** Browsers allow sound only after a tap or key press, so call this from one. */
function wake() {
  openOutput();
  if (!ready) {
    ready = true;
    setContext(new Context(output));
  }
}

const drumSounds = { kick, snare, hat };
const drumVolume: Record<DrumSound, number> = { kick: 0.55, snare: 0.26, hat: 0.1 };

const ticks = (beats: number) => `${Math.round(beats * getTransport().PPQ)}i`;

function schedule(next: Track) {
  const transport = getTransport();
  const countIn = next.beatsPerBar;
  const length = trackLength(next);
  transport.cancel();
  transport.bpm.value = state.bpm;
  // The count-in comes before the loop, so it is heard once.
  transport.loopStart = ticks(countIn);
  transport.loopEnd = ticks(countIn + length);
  transport.loop = true;

  for (let beat = -countIn; beat < length; beat++) {
    const strong = (beat + countIn) % next.beatsPerBar === 0;
    transport.schedule((time) => {
      const quiet = next.quietBars?.includes(Math.floor(beat / next.beatsPerBar) + 1);
      if (bus && (beat < 0 || (state.metronome && !quiet))) {
        play(
          buffer(strong ? 'strong click' : 'click', (rate) => click(rate, strong)),
          time,
          beat < 0 ? 0.5 : 0.28,
          bus,
        );
      }
      if (bus && beat >= 0 && !quiet) {
        // Read now, so that the student can change the drums while the music plays.
        for (const hit of drumBar(state.drums, next.beatsPerBar)) {
          const wait = hit.beat - (beat % next.beatsPerBar);
          if (wait < 0 || wait >= 1) continue;
          play(buffer(hit.sound, drumSounds[hit.sound]), time + (wait * 60) / state.bpm, drumVolume[hit.sound], bus);
        }
      }
      beatListeners.forEach((listener) => listener(beat, time));
    }, ticks(beat + countIn));
  }

  for (const event of next.events) {
    transport.schedule((time) => {
      if (!bus) return;
      if (!event.ring) hush(time, event.hand);
      ring(next.instrument, event, time, bus);
    }, ticks(event.beat + countIn));
  }
}

function openBus() {
  bus = output.createGain();
  bus.connect(output.destination);
}

function closeBus() {
  if (bus) fade(bus, output.currentTime);
  bus = undefined;
}

/** Chooses what to play next. Stops anything playing now. The speed stays as it was. */
export function load(next: Track) {
  stop();
  track = next;
}

/** Call from a tap or key press. Starts with a one-bar count-in, or carries on after a pause. */
export function start() {
  if (!track || state.status === 'playing') return;
  wake();
  for (const { notes, touch } of track.events) {
    notes.forEach((note) => (touch === 'mute' ? mutedBuffer(note) : noteBuffer(track!.instrument, note)));
  }
  if (state.status === 'stopped') schedule(track);
  openBus();
  getTransport().start('+0.05');
  change({ status: 'playing' });
}

export function pause() {
  if (state.status !== 'playing') return;
  if (following) return stop();
  getTransport().pause();
  closeBus();
  change({ status: 'paused' });
}

export function stop() {
  if (state.status === 'stopped') return;
  if (following) {
    following = undefined;
  } else {
    getTransport().stop();
    closeBus();
  }
  change({ status: 'stopped' });
}

export function setBpm(bpm: number) {
  const next = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
  if (state.status !== 'stopped') getTransport().bpm.value = next;
  change({ bpm: next });
}

/**
 * The moment of a tap on the audio clock. A recording is not played by this app, so there is no
 * delay to allow for. Needs the sound output to be open already, because opening it takes time.
 */
export function tapTime(event: { timeStamp: number }): number {
  openOutput();
  const since = (performance.now() - event.timeStamp) / 1000;
  return output.currentTime - Math.min(0.2, Math.max(0, since));
}

/** Starts the chart at its first beat, in time with a recording. The app itself stays silent. */
export function startFollowing(time: number, bpm: number) {
  if (!track || state.status !== 'stopped') return;
  following = follow(time, bpm);
  change({ status: 'playing', bpm: Math.round(bpm) });
}

/** A tap on the first beat of a bar brings the chart back to the recording. Returns the speed. */
export function correctFollowing(time: number): number | undefined {
  if (!track || !following) return;
  following = backInTime(following, time, track.beatsPerBar);
  change({ bpm: Math.round(following.bpm) });
  return following.bpm;
}

export const setMetronome = (metronome: boolean) => change({ metronome });

/** Drums keep the time in place of the click. The student can turn the click back on. */
export function setDrums(drums: DrumId) {
  if (drums !== state.drums) change({ drums, metronome: drums === 'none' });
}

/**
 * Where the music is, in beats from 0, as heard now. Negative during the count-in.
 * Null when stopped.
 */
export function beatNow(): number | null {
  if (!track || state.status === 'stopped') return null;
  if (following) return beatAt(following, output.currentTime, trackLength(track));
  const transport = getTransport();
  const position =
    state.status === 'paused' ? transport.ticks : transport.getTicksAtTime(Math.max(0, heardNow()));
  return position / transport.PPQ - track.beatsPerBar;
}
