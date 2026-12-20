import { useState, type ReactNode } from 'react';
import { Icon } from '../../app/components/icons.tsx';
import { StringLabel, StringNeck } from '../../diagrams/StringNeck.tsx';
import { TunerMeter } from '../../diagrams/TunerMeter.tsx';
import { openString } from '../../music/guitar.ts';
import { pitchClass } from '../../music/notes.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { StringStage } from '../lesson/StringStage.tsx';
import { advice, verdictOf } from './tuning.ts';
import { useTuner } from './useTuner.ts';

/** Defined once, so that it runs when the tuner opens and not on every reading. */
const bringIntoView = (box: HTMLDivElement | null) => box?.scrollIntoView({ block: 'nearest' });

/** Listens to one string at a time and says which way to turn its peg. */
export function Tuner({ whileOff }: { whileOff?: ReactNode }) {
  const leftHanded = usePreferences().guitarHand === 'left';
  /** The string being tuned, or null to work it out from the sound. */
  const [chosen, setChosen] = useState<number | null>(null);
  const { status, reading: latest, tuned, ringing, start, stop } = useTuner(chosen);
  // After choosing a string, the reading of the one before no longer counts.
  const reading = chosen === null || latest?.string === chosen ? latest : null;
  const listening = status === 'listening';
  const verdict = reading ? verdictOf(reading.cents) : null;
  const string = reading?.string ?? chosen;

  if (status === 'missing') {
    return (
      <div className="space-y-3">
        <p className="card p-4 font-semibold">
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
          className="btn btn-primary min-h-14"
        >
          <Icon name="microphone" />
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
    // Held sideways, the note sits beside the neck so that both fit on the screen.
    <div
      ref={bringIntoView}
      className="scroll-mt-3 scroll-mb-24 space-y-2 short:grid short:grid-cols-2 short:gap-x-4 short:space-y-0"
    >
      <fieldset className="contents">
        <legend className="sr-only">String to tune</legend>
        <div className="max-md:portrait:-mx-4">
          <div className="ground rounded-none px-4 pt-3 pb-4 text-center short:h-full short:py-1">
            <p className="flex items-baseline justify-center gap-3">
              <span className="font-heading text-6xl leading-none font-black font-stretch-[130%] short:text-4xl">
                {string === null ? '–' : pitchClass(openString(string))}
              </span>
              <span className="text-lg font-semibold">{string === null ? 'Pluck one string' : `String ${string}`}</span>
            </p>
            <TunerMeter
              cents={reading?.cents ?? null}
              inTune={verdict === 'in tune'}
              className="mx-auto mt-3 w-full max-w-md short:mt-1 short:max-h-20"
            />
            <p role="status" className="mt-1 grid min-h-14 place-items-center text-xl leading-tight font-bold short:min-h-11 short:text-lg">
              {verdict ? `${verdict === 'in tune' ? '✓ ' : ''}${advice[verdict]}` : 'Listening…'}
            </p>
          </div>
        </div>
        <StringStage>
          {(box, edges) => (
            <StringNeck box={box} edges={edges} leftHanded={leftHanded} lit={string === null ? [] : [string]} ringing={ringing}>
              {(option) => {
                const done = tuned.includes(option);
                return (
                  <label className="absolute inset-0 cursor-pointer has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-pearl">
                    <input
                      type="radio"
                      name="string"
                      checked={option === chosen}
                      onChange={() => setChosen(option)}
                      aria-label={`String ${option}, ${pitchClass(openString(option))}${done ? ', in tune' : ''}`}
                      className="absolute inset-0 cursor-pointer appearance-none outline-none forced-colors:checked:border-4"
                    />
                    <StringLabel string={option} chosen={option === chosen} tuned={done} />
                  </label>
                );
              }}
            </StringNeck>
          )}
        </StringStage>
        <div className="flex items-center justify-between gap-3 pt-3 short:col-span-2 short:pt-2">
          <label
            className={`btn relative px-4 text-base has-focus-visible:outline-3 has-focus-visible:outline-offset-2 ${
              chosen === null ? 'btn-primary' : 'btn-quiet'
            }`}
          >
            <input
              type="radio"
              name="string"
              checked={chosen === null}
              onChange={() => setChosen(null)}
              className="absolute inset-0 cursor-pointer appearance-none rounded-xl outline-none forced-colors:checked:border-4"
            />
            Any string
          </label>
          <button type="button" onClick={stop} className="min-h-11 px-3 font-semibold underline">
            Stop listening
          </button>
        </div>
      </fieldset>
    </div>
  );
}
