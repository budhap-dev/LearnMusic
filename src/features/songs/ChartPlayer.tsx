import { useEffect, useMemo, useState } from 'react';
import type { ChordChart } from '../../../content/schema.ts';
import { Select } from '../../app/components/Select.tsx';
import { useBeat, useTrack } from '../../audio/hooks.ts';
import { setBpm } from '../../audio/transport.ts';
import { eventAt, trackLength, type Track } from '../../audio/track.ts';
import { describeVoicing } from '../../diagrams/describe.ts';
import { Timeline } from '../../diagrams/Timeline.tsx';
import type { DrumId } from '../../music/drums.ts';
import { transposeChords } from '../../music/chords.ts';
import { shapeNotes } from '../../music/guitar.ts';
import { isPicking, pluckedAt } from '../../music/picking.ts';
import { midi, noteFromMidi, isBlackKey, pitchClass } from '../../music/notes.ts';
import { leftHand, rightHand } from '../../music/piano.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { hasShape, shapeOf } from '../chords.ts';
import { BarPattern } from '../player/BarPattern.tsx';
import { DrumSelect } from '../player/DrumSelect.tsx';
import { NowChord } from '../player/NowChord.tsx';
import { PlayerLayout } from '../player/PlayerLayout.tsx';
import { eventsFor, pickingEvents, rhythm, withCapo, type RhythmId } from '../player/rhythm.ts';
import { capoChoices, firstBars, guitarShapesFor, keyChoices, sectionsOf } from './arrange.ts';

/** A comfortable speed for practice when the song's own is not confirmed. */
const PRACTICE_BPM = 70;

const rhythmNames: Record<Instrument, [RhythmId, string][]> = {
  guitar: [
    ['hold', 'One strum a bar'],
    ['beats', 'Down on every beat'],
    ['folk', 'Folk strum'],
    ['down-up', 'Down and up'],
    ['eighths', 'Down and up, no gaps'],
    ['offbeat', 'Between the beats'],
    ['muted', 'Strum and mute'],
    ['accents', 'Soft and loud'],
    ['pick', 'Pick one string a beat'],
    ['pick-flow', 'Pick two strings a beat'],
    ['pick-pinch', 'Pick with a pinch'],
  ],
  piano: [
    ['hold', 'Hold each chord'],
    ['beats', 'Play on every beat'],
    ['long-short', 'Long, short, short'],
    ['eighths', 'Twice on every beat'],
  ],
};

interface Props {
  song: ChordChart;
  instrument: Instrument;
  /** The rhythm to start with. */
  startRhythm?: RhythmId;
  startDrums?: DrumId;
}

/** A chord chart to play along with. Choices below the player change how it is played. */
export function ChartPlayer({ song, instrument, startRhythm = 'hold', startDrums }: Props) {
  const guitar = instrument === 'guitar';
  const leftHanded = usePreferences().guitarHand === 'left';
  const reduced = useReducedMotion();
  const beatsPerBar = Number(song.timeSignature[0]);
  const bpm = song.bpm ?? PRACTICE_BPM;

  // Guitar starts in the song's key. Piano starts in the easy key.
  const [shift, setShift] = useState(guitar ? 0 : -song.piano.keyboardTranspose);
  const [capo, setCapo] = useState(song.guitar.capo);
  const [easy, setEasy] = useState(true);
  const [bass, setBass] = useState(true);
  const [rhythmId, setRhythmId] = useState<RhythmId>(startRhythm);
  /** Which section goes round, or -1 for the whole song. */
  const [only, setOnly] = useState(-1);

  const sections = useMemo(() => sectionsOf(song), [song]);
  const picking = guitar && isPicking(rhythmId) ? rhythmId : null;

  const { track, bars, starts } = useMemo(() => {
    const chosen = only < 0 ? sections : [sections[only]!];
    const sounding = chosen.flatMap((section) => section.chords);
    const shown = guitar
      ? guitarShapesFor(song, sounding, { shift, capo, easy }, hasShape)!
      : transposeChords(sounding, song.key, shift);
    const played = shown.map((chord) =>
      guitar
        ? { notes: withCapo(shapeNotes(shapeOf(chord).frets), capo) }
        : { notes: rightHand(chord).notes, bass: bass ? leftHand(chord) : undefined },
    );
    return {
      bars: shown,
      starts: firstBars(chosen),
      track: {
        instrument,
        beatsPerBar,
        events: picking
          ? pickingEvents(shown.map(shapeOf), picking, beatsPerBar, capo)
          : eventsFor(played, rhythm(rhythmId, beatsPerBar), beatsPerBar, guitar),
      } satisfies Track,
    };
  }, [song, instrument, guitar, sections, only, shift, capo, easy, bass, rhythmId, picking, beatsPerBar]);
  useTrack(track, bpm);

  const beat = useBeat((b) => (b === null ? null : reduced ? Math.floor(b * 2) / 2 : b));
  const at = Math.max(0, beat ?? 0);
  const bar = Math.floor(at / beatsPerBar) % bars.length;
  const chord = bars[bar]!;
  const next = bars[(bar + 1) % bars.length]!;
  const playing = beat !== null && beat >= 0;
  const inBar = playing ? at % beatsPerBar : null;
  const section = starts.findLast(({ first }) => first <= bar)!;

  // Strings light up for a moment at each strum. Piano keys stay lit while they are held.
  const event = playing ? track.events[eventAt(track.events, at)] : undefined;
  const sounding = event !== undefined && event.touch !== 'mute' && (!guitar || picking !== null || at - event.beat < 0.5);

  // Left and right arrows choose a section, unless a control is using them.
  useEffect(() => {
    const onKey = ({ key, target }: KeyboardEvent) => {
      if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
      if ((target as Element).closest('input, select, textarea')) return;
      const last = sections.length - 1;
      if (last > 0) setOnly((now) => Math.max(-1, Math.min(last, now + (key === 'ArrowRight' ? 1 : -1))));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sections]);

  const changeKey = (nextShift: number) => {
    setShift(nextShift);
    const choices = capoChoices(song, nextShift, easy, hasShape);
    if (guitar && !choices.includes(capo)) setCapo(choices[0]!);
  };
  const changeEasy = (nextEasy: boolean) => {
    setEasy(nextEasy);
    const choices = capoChoices(song, shift, nextEasy, hasShape);
    if (!choices.includes(capo)) setCapo(choices[0]!);
  };

  const voicing = guitar ? undefined : rightHand(chord);
  const top = guitar ? 0 : Math.max(midi('E5'), ...bars.flatMap((name) => rightHand(name).notes.map(midi)));
  const highest = noteFromMidi(isBlackKey(noteFromMidi(top)) ? top + 1 : top);
  // How far the keyboard must be raised for these keys to match the recording.
  const toRecording = ((((-shift + 6) % 12) + 12) % 12) - 6;
  const keys = keyChoices(song);
  // Offer easier shapes only when they would change something.
  const shapes = (simple: boolean) =>
    guitarShapesFor(song, Object.values(song.progressions).flat(), { shift, capo, easy: simple }, hasShape)?.join();
  const hasEasier = shapes(true) !== shapes(false);

  return (
    <div className="space-y-5">
      <PlayerLayout
        count={
          <BarPattern
            id={rhythmId}
            beatsPerBar={beatsPerBar}
            inBar={inBar}
            shape={guitar ? shapeOf(chord) : undefined}
          />
        }
      >
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 font-bold">
          <span className="text-xl">{section.label}</span>
          <span>
            {guitar ? (capo > 0 ? `Capo on fret ${capo}` : 'No capo') : `Playing in ${keys.find((k) => k.shift === shift)!.name}`}
          </span>
        </p>
        <Timeline
          items={bars.map((label, i) => ({ beat: i * beatsPerBar, length: beatsPerBar, label }))}
          length={trackLength(track)}
          beatsPerBar={beatsPerBar}
          beat={beat ?? 0}
          started={beat !== null}
          loop
          description={`Chords in order: ${bars.join(', ')}`}
          className="w-full short:mx-auto short:max-w-84"
        />
        <NowChord
          chord={chord}
          next={next}
          countingIn={beat !== null && beat < 0}
          sounding={sounding}
          guitar={
            guitar
              ? {
                  shape: shapeOf(chord),
                  nextShape: shapeOf(next),
                  progress: reduced ? 0 : Math.max(0, (at % beatsPerBar) - (beatsPerBar - 1)),
                  leftHanded,
                  strings: picking ? pluckedAt(picking, beatsPerBar, inBar ?? 0, shapeOf(chord).frets) : undefined,
                }
              : undefined
          }
          piano={
            voicing && {
              ...voicing,
              from: 'C4',
              to: highest,
              description: describeVoicing({ hand: 'right', ...voicing }),
              bass: bass ? pitchClass(leftHand(chord)) : undefined,
            }
          }
        />
      </PlayerLayout>

      {song.bpm !== null && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Speed compared with the song">
          {[50, 75, 100].map((percent) => (
            <button
              key={percent}
              type="button"
              onClick={() => setBpm((bpm * percent) / 100)}
              className="btn btn-quiet min-h-11 px-4 text-base"
            >
              {percent === 100 ? 'Full speed' : `${percent}%`}
            </button>
          ))}
        </div>
      )}

      <section aria-label="How to play it" className="card space-y-4 p-4">
        <h2 className="text-xl">Make it yours</h2>
        <div className="flex flex-wrap gap-4">
          {sections.length > 1 && (
            <Select label="Practise" value={only} onChange={(value) => setOnly(Number(value))}>
              <option value={-1}>Whole song</option>
              {sections.map(({ label }, i) => (
                <option key={i} value={i}>
                  {label}
                </option>
              ))}
            </Select>
          )}
          <Select label="Rhythm" value={rhythmId} onChange={(value) => setRhythmId(value as RhythmId)}>
            {rhythmNames[instrument].map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
          <DrumSelect start={startDrums} />
          <Select
            label={guitar ? 'Key it sounds in' : 'Key to play in'}
            value={shift}
            onChange={(value) => changeKey(Number(value))}
          >
            {keys.map((key) => (
              <option key={key.shift} value={key.shift}>
                {key.name}
                {key.shift === 0
                  ? ' (the song)'
                  : !guitar && key.shift === -song.piano.keyboardTranspose
                    ? ' (easiest)'
                    : ''}
              </option>
            ))}
          </Select>
          {guitar && (
            <Select label="Capo" value={capo} onChange={(value) => setCapo(Number(value))}>
              {capoChoices(song, shift, easy, hasShape).map((fret) => (
                <option key={fret} value={fret}>
                  {fret === 0 ? 'No capo' : `Fret ${fret}`}
                </option>
              ))}
            </Select>
          )}
        </div>
        {song.rights.basis !== 'original' && (
          <p className="text-muted">The rhythms and drums are ours, for practice. The recording may use others.</p>
        )}
        {((guitar && hasEasier) || !guitar) && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
            <input
              type="checkbox"
              checked={guitar ? easy : bass}
              onChange={(e) => (guitar ? changeEasy(e.target.checked) : setBass(e.target.checked))}
              className="size-6 accent-(--accent)"
            />
            {guitar ? 'Use easier chord shapes' : 'Add left-hand bass notes'}
          </label>
        )}
        {!guitar && (
          <p>
            {toRecording === 0
              ? 'This matches the key of the recording.'
              : `To match the recording, set your keyboard’s transpose button to ${toRecording > 0 ? '+' : '−'}${Math.abs(toRecording)}.`}
          </p>
        )}
      </section>
    </div>
  );
}
