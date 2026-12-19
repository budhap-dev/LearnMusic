import { useState, type ReactNode } from 'react';
import { TunerMeter } from '../../diagrams/TunerMeter.tsx';
import { openString } from '../../music/guitar.ts';
import { pitchClass } from '../../music/notes.ts';
import { advice, verdictOf } from './tuning.ts';
import { useTuner } from './useTuner.ts';

const button = 'inline-flex min-h-14 items-center justify-center rounded-full px-6 text-lg font-bold';

/** Defined once, so that it runs when the tuner opens and not on every reading. */
const bringIntoView = (box: HTMLDivElement | null) => box?.scrollIntoView({ block: 'nearest' });

/** Listens to one string at a time and says which way to turn its peg. */
export function Tuner({ whileOff }: { whileOff?: ReactNode }) {
  /** The string being tuned, or null to work it out from the sound. */
  const [chosen, setChosen] = useState<number | null>(null);
  const { status, reading: latest, tuned, start, stop } = useTuner(chosen);
  // After choosing a string, the reading of the one before no longer counts.
  const reading = chosen === null || latest?.string === chosen ? latest : null;
  const listening = status === 'listening';
  const verdict = reading ? verdictOf(reading.cents) : null;
  const string = reading?.string ?? chosen;

  if (status === 'missing') {
    return (
      <div className="space-y-3">
        <p className="rounded-xl bg-surface p-4 font-semibold">
          No microphone was found. Check that one is connected, and that the address of this page starts with https. You
          can still tune by ear.
        </p>
        {whileOff}
      </div>
    );
  }

  if (!listening) {
    return (
      <div className="space-y-3">
        <p>The app listens to one string at a time. The sound stays on your device and is never recorded.</p>
        <button
          type="button"
          onClick={() => void start()}
          disabled={status === 'asking'}
          className={`${button} bg-accent text-on-accent`}
        >
          {status === 'asking' ? 'Waiting for the microphone…' : 'Start the tuner'}
        </button>
        {status === 'refused' && (
          <p role="alert" className="font-semibold">
            The app could not use the microphone. Allow it in your browser’s settings for this page, then press Start
            again.
          </p>
        )}
        {whileOff}
      </div>
    );
  }

  return (
    // Held sideways, the note sits beside the meter so that both fit on the screen.
    <div
      ref={bringIntoView}
      className="scroll-mt-3 scroll-mb-24 space-y-4 short:grid short:grid-cols-[7rem_minmax(0,1fr)] short:items-center short:gap-x-4 short:gap-y-1 short:space-y-0"
    >
      <div className="text-center short:row-span-2">
        <p className="text-6xl leading-tight font-bold">
          {string === null ? '–' : pitchClass(openString(string))}
          <span className="block text-lg font-semibold text-muted">
            {string === null ? 'Pluck one string' : `String ${string}`}
          </span>
        </p>
      </div>
      <TunerMeter cents={reading?.cents ?? null} inTune={verdict === 'in tune'} className="mx-auto w-full max-w-md short:max-h-24" />
      <p role="status" className={`min-h-14 text-center text-xl font-bold short:min-h-8 ${verdict === 'in tune' ? 'text-ok' : ''}`}>
        {verdict ? `${verdict === 'in tune' ? '✓ ' : ''}${advice[verdict]}` : 'Listening…'}
      </p>
      <fieldset className="short:col-span-2">
        <legend className="mb-2 font-semibold">String to tune</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {[null, 6, 5, 4, 3, 2, 1].map((option) => {
            const on = option === chosen;
            const done = option !== null && tuned.includes(option);
            return (
              <label
                key={option}
                className={`relative grid min-h-14 cursor-pointer place-items-center rounded-xl border-3 text-center leading-tight font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 ${
                  on ? 'border-accent bg-accent text-on-accent' : 'border-transparent bg-surface'
                }`}
              >
                <input
                  type="radio"
                  name="string"
                  checked={on}
                  onChange={() => setChosen(option)}
                  aria-label={
                    option === null
                      ? 'Any string'
                      : `String ${option}, ${pitchClass(openString(option))}${done ? ', in tune' : ''}`
                  }
                  className="absolute inset-0 cursor-pointer appearance-none rounded-lg outline-none forced-colors:checked:border-4"
                />
                {option === null ? (
                  <span>Any</span>
                ) : (
                  <span>
                    <span className="block text-sm font-semibold">{option}</span>
                    <span className="block text-lg">
                      {pitchClass(openString(option))}
                      {done && ' ✓'}
                    </span>
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="text-center short:col-span-2">
        <button type="button" onClick={stop} className="min-h-11 px-3 font-semibold underline">
          Stop listening
        </button>
      </p>
    </div>
  );
}
