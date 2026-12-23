import { frequency, midi } from '../music/notes.ts';
import type { Instrument } from '../storage/preferences.ts';
import { mutedString, pianoNote, pluckedString } from './tones.ts';
import type { TrackEvent } from './track.ts';

// The app's one audio output, and how a note is played on it. It keeps no time: that is in
// transport.ts, which is much larger. Pages that only play a note need this file alone.

/** Undefined until the first tap that makes a sound. */
export let output: AudioContext;
/** What is sounding now, with the hand that plays it when a piano plays with both. */
let ringing: { gain: GainNode; hand?: 'left' | 'right' }[] = [];
const buffers = new Map<string, AudioBuffer>();

/** Browsers allow sound only after a tap or key press, so call this from one. */
export function openOutput() {
  output ??= new AudioContext({ latencyHint: 'interactive' });
  if (output.state !== 'running') output.resume().catch(() => undefined);
}

/** The moment being heard now. Sound takes time to reach the speaker, or longer to headphones. */
export function heardNow(): number {
  return output.currentTime - (output.outputLatency || output.baseLatency || 0);
}

export function buffer(name: string, make: (sampleRate: number) => Float32Array): AudioBuffer {
  let found = buffers.get(name);
  if (!found) {
    const samples = make(output.sampleRate);
    found = output.createBuffer(1, samples.length, output.sampleRate);
    found.getChannelData(0).set(samples);
    buffers.set(name, found);
  }
  return found;
}

export const noteBuffer = (instrument: Instrument, note: string) =>
  buffer(`${instrument} ${midi(note)}`, (rate) =>
    instrument === 'guitar'
      ? pluckedString(frequency(note), rate)
      : pianoNote(frequency(note), rate),
  );

export const mutedBuffer = (note: string) =>
  buffer(`muted ${midi(note)}`, (rate) => mutedString(frequency(note), rate));

const loudness = { mute: 0.8, loud: 1.3, soft: 0.4 };

export function play(sound: AudioBuffer, time: number, volume: number, into: AudioNode): GainNode {
  const source = output.createBufferSource();
  const gain = output.createGain();
  source.buffer = sound;
  gain.gain.value = volume;
  source.connect(gain).connect(into);
  source.start(time);
  return gain;
}

export function fade(gain: GainNode, time: number) {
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

/** Fades everything that is ringing, or only what one hand plays. */
export function hush(time: number, hand?: 'left' | 'right') {
  const stopping = ringing.filter((item) => !hand || item.hand === hand);
  stopping.forEach(({ gain }) => fade(gain, time));
  ringing = ringing.filter((item) => !stopping.includes(item));
}

/** Plays notes, and keeps them so that `hush` can stop them. */
export function ring(
  instrument: Instrument,
  event: Parameters<typeof playNotes>[1] & Pick<TrackEvent, 'hand'>,
  time: number,
  into: AudioNode,
) {
  ringing.push(...playNotes(instrument, event, time, into).map((gain) => ({ gain, hand: event.hand })));
}

/** Plays notes straight away, outside any track. Call it from a tap or key press. */
export function playNow(instrument: Instrument, notes: readonly string[], strum?: 'down' | 'up') {
  openOutput();
  const time = output.currentTime + 0.01;
  hush(time);
  ring(instrument, { notes, strum }, time, output.destination);
}

const plucked = new Map<string, GainNode>();

/** Plays one guitar string straight away and lets the others ring on. Call it from a tap or a drag. */
export function pluck(note: string) {
  openOutput();
  const time = output.currentTime + 0.005;
  // The same string starts again, so its last note ends.
  const before = plucked.get(note);
  if (before) {
    fade(before, time);
    ringing = ringing.filter(({ gain }) => gain !== before);
  }
  // Quiet enough for six strings at once.
  const gain = play(noteBuffer('guitar', note), time, 0.28, output.destination);
  plucked.set(note, gain);
  ringing.push({ gain });
}

/** How long the sound of an instrument lasts, in seconds, before it fades. */
const SHORT = 0.25;
/** Open string 3, and the C above middle C. */
const samples: Record<Instrument, string> = { guitar: 'G3', piano: 'C5' };

/**
 * One very short note, to say which instrument was chosen. Call it from a tap or key press.
 * It is never needed, so a browser that cannot play it changes nothing else.
 */
export function playSample(instrument: Instrument) {
  try {
    openOutput();
    // Made short, as a whole note takes a slow phone too long to work out.
    const make = instrument === 'guitar' ? pluckedString : pianoNote;
    const sound = buffer(`short ${instrument}`, (rate) => make(frequency(samples[instrument]), rate, SHORT * 2));
    const time = output.currentTime + 0.01;
    hush(time);
    const gain = play(sound, time, 0.4, output.destination);
    fade(gain, time + SHORT);
    ringing.push({ gain });
  } catch {
    // No sound on this device.
  }
}
