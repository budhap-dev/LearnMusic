// Only the clock of Tone.js. Importing 'tone' itself brings every instrument and effect, and
// makes an audio context at once, which holds up the page on a phone.
import 'tone/build/esm/core/clock/Transport.js';
import { Context } from 'tone/build/esm/core/context/Context.js';
import { getContext, setContext } from 'tone/build/esm/core/Global.js';
import type { Instrument } from '../storage/preferences.ts';
import { drumBar, type DrumId, type DrumSound } from '../music/drums.ts';
import { frequency, midi } from '../music/notes.ts';
import { click, hat, kick, mutedString, pianoNote, pluckedString, snare } from './tones.ts';
import { trackLength, type Track, type TrackEvent } from './track.ts';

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
  loop: boolean;
}

export const MIN_BPM = 30;
export const MAX_BPM = 160;

const getTransport = () => getContext().transport;

let state: TransportState = { status: 'stopped', bpm: 60, metronome: true, drums: 'none', loop: true };
const listeners = new Set<() => void>();
const beatListeners = new Set<(beat: number, time: number) => void>();

let track: Track | undefined;
let output: AudioContext;
let bus: GainNode | undefined;
let ringing: GainNode[] = [];
const buffers = new Map<string, AudioBuffer>();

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
  if (!output) {
    output = new AudioContext({ latencyHint: 'interactive' });
    setContext(new Context(output));
    // Tone stops the clock by itself at the end of a track that does not loop.
    // The event arrives late, so check that nothing has started again since.
    getTransport().on('stop', () => {
      if (getTransport().state === 'stopped') change({ status: 'stopped' });
    });
  }
  if (output.state !== 'running') void output.resume();
}

/** The moment being heard now. Sound takes time to reach the speaker, or longer to headphones. */
export function heardNow(): number {
  return output.currentTime - (output.outputLatency || output.baseLatency || 0);
}

function buffer(name: string, make: (sampleRate: number) => Float32Array): AudioBuffer {
  let found = buffers.get(name);
  if (!found) {
    const samples = make(output.sampleRate);
    found = output.createBuffer(1, samples.length, output.sampleRate);
    found.getChannelData(0).set(samples);
    buffers.set(name, found);
  }
  return found;
}

const noteBuffer = (instrument: Instrument, note: string) =>
  buffer(`${instrument} ${midi(note)}`, (rate) =>
    instrument === 'guitar'
      ? pluckedString(frequency(note), rate)
      : pianoNote(frequency(note), rate),
  );

const mutedBuffer = (note: string) =>
  buffer(`muted ${midi(note)}`, (rate) => mutedString(frequency(note), rate));

const drumSounds = { kick, snare, hat };
const drumVolume: Record<DrumSound, number> = { kick: 0.55, snare: 0.26, hat: 0.1 };

const loudness = { mute: 0.8, loud: 1.3, soft: 0.4 };

function play(sound: AudioBuffer, time: number, volume: number, into: AudioNode): GainNode {
  const source = output.createBufferSource();
  const gain = output.createGain();
  source.buffer = sound;
  gain.gain.value = volume;
  source.connect(gain).connect(into);
  source.start(time);
  return gain;
}

function fade(gain: GainNode, time: number) {
  gain.gain.setTargetAtTime(0, time, 0.03);
}

const STRUM_GAP = 0.022;

function playNotes(
  instrument: Instrument,
  { notes, strum, touch }: Pick<TrackEvent, 'notes' | 'strum' | 'touch'>,
  time: number,
  into: AudioNode,
): GainNode[] {
  const order = strum === 'up' ? [...notes].reverse() : notes;
  const volume = ((touch ? loudness[touch] : 1) * 0.55) / Math.sqrt(notes.length);
  const sound = (note: string) => (touch === 'mute' ? mutedBuffer(note) : noteBuffer(instrument, note));
  return order.map((note, i) =>
    play(sound(note), time + (strum ? i * STRUM_GAP : 0), volume, into),
  );
}

/** Plays notes straight away, outside any track. Call it from a tap or key press. */
export function playNow(instrument: Instrument, notes: readonly string[], strum?: 'down' | 'up') {
  wake();
  const time = output.currentTime + 0.01;
  ringing.forEach((gain) => fade(gain, time));
  ringing = playNotes(instrument, { notes, strum }, time, output.destination);
}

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
  transport.loop = state.loop;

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
      if (!event.ring) {
        ringing.forEach((gain) => fade(gain, time));
        ringing = [];
      }
      ringing.push(...playNotes(next.instrument, event, time, bus));
    }, ticks(event.beat + countIn));
  }

  transport.schedule((time) => {
    if (!state.loop) {
      ringing.forEach((gain) => fade(gain, time));
      transport.stop(time);
    }
  }, ticks(countIn + length));
}

function openBus() {
  bus = output.createGain();
  bus.connect(output.destination);
}

function closeBus() {
  if (bus) fade(bus, output.currentTime);
  bus = undefined;
  ringing = [];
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
  getTransport().pause();
  closeBus();
  change({ status: 'paused' });
}

export function stop() {
  if (state.status === 'stopped') return;
  getTransport().stop();
  closeBus();
  change({ status: 'stopped' });
}

export function setBpm(bpm: number) {
  const next = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
  if (state.status !== 'stopped') getTransport().bpm.value = next;
  change({ bpm: next });
}

export const setMetronome = (metronome: boolean) => change({ metronome });

/** Drums keep the time in place of the click. The student can turn the click back on. */
export function setDrums(drums: DrumId) {
  if (drums !== state.drums) change({ drums, metronome: drums === 'none' });
}

export function setLoop(loop: boolean) {
  if (state.status !== 'stopped') getTransport().loop = loop;
  change({ loop });
}

/**
 * Where the music is, in beats from 0, as heard now. Negative during the count-in.
 * Null when stopped.
 */
export function beatNow(): number | null {
  if (!track || state.status === 'stopped') return null;
  const transport = getTransport();
  const position =
    state.status === 'paused' ? transport.ticks : transport.getTicksAtTime(Math.max(0, heardNow()));
  return position / transport.PPQ - track.beatsPerBar;
}

/** Whether sound is really running. False if the browser is still blocking it. */
export const isRunning = () => Boolean(output) && getContext().state === 'running';
