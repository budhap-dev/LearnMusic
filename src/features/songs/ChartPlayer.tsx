import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import type { ChordChart } from '../../../content/schema.ts';
import { Icon } from '../../app/components/icons.tsx';
import { Select } from '../../app/components/Select.tsx';
import { Switch } from '../../app/components/Switch.tsx';
import { useTrack } from '../../audio/hooks.ts';
import type { Track } from '../../audio/track.ts';
import { openOutput } from '../../audio/output.ts';
import { getState, setBpm, stop } from '../../audio/transport.ts';
import { transposeChords } from '../../music/chords.ts';
import type { DrumId } from '../../music/drums.ts';
import { shapeNotes } from '../../music/guitar.ts';
import { isBlackKey, midi, noteFromMidi } from '../../music/notes.ts';
import { leftHand, rightHand } from '../../music/piano.ts';
import { isPicking } from '../../music/picking.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { findShape, hasShape, isBarre, shapeOf } from '../chords.ts';
import type { SheetLine } from '../import/chordpro.ts';
import { Sheet } from '../import/Sheet.tsx';
import { ChordScreen } from '../player/ChordScreen.tsx';
import { DrumSelect, useDrums } from '../player/DrumSelect.tsx';
import { FollowControls } from '../player/FollowControls.tsx';
import { ClickBox, PlayerControls } from '../player/PlayerControls.tsx';
import { SongParts } from '../player/SongParts.tsx';
import { brokenEvents, eventsFor, pickingEvents, rhythm, withCapo, type RhythmId } from '../player/rhythm.ts';
import { capoChoices, firstBars, guitarShapesFor, keyChoices, missingWithoutCapo, sectionsOf, suggestCapo } from './arrange.ts';
import { useSetUp } from './SetUp.tsx';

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
    ['accents', 'Soft and loud'],
    ['broken', 'Broken chords'],
  ],
};

interface Props {
  song: ChordChart;
  instrument: Instrument;
  /** The rhythm to start with. */
  startRhythm?: RhythmId;
  startDrums?: DrumId;
  /** The close button and title, when the song has a page of its own. */
  title?: ReactNode;
  /** The words and chords of a student's own file, with the chords as they sound. */
  sheet?: SheetLine[];
}

/** Shapes for some chords. In a student's own file, a few may have no picture. */
const shapesFor = (song: ChordChart, sounding: string[], choice: { shift: number; capo: number; easy: boolean }) =>
  guitarShapesFor(song, sounding, choice, hasShape) ?? guitarShapesFor(song, sounding, choice, () => true)!;

/** The strings of a shape, or only the notes of a chord that has no picture. */
const soundOf = (chord: string) => {
  const shape = findShape(chord);
  return shape ? shapeNotes(shape.frets) : rightHand(chord).notes;
};

const signed = (number: number) => `${number > 0 ? '+' : '−'}${Math.abs(number)}`;

const handOf = (chord: string) => ({ hand: 'right' as const, ...rightHand(chord) });

/** A chord chart to play along with. The choices in Set up change how it is played. */
export function ChartPlayer({ song, instrument, startRhythm = 'hold', startDrums, title, sheet }: Props) {
  const guitar = instrument === 'guitar';
  const beatsPerBar = Number(song.timeSignature[0]);
  const bpm = song.bpm ?? PRACTICE_BPM;

  // Guitar starts in the song's key. Piano starts in the easy key.
  const [shift, setShift] = useState(guitar ? 0 : -song.piano.keyboardTranspose);
  const [capo, setCapo] = useState(song.guitar.capo);
  const [easy, setEasy] = useState(true);
  const [bass, setBass] = useState(true);
  const [chosenRhythm, setRhythmId] = useState<RhythmId>(startRhythm);
  /** Which section goes round, or -1 for the whole song. */
  const [only, setOnly] = useState(-1);
  /** Playing with the official recording. `left` after that, so that Play can take the focus. */
  const [recording, setRecording] = useState<'on' | 'left'>();
  const following = recording === 'on';

  const sections = useMemo(() => sectionsOf(song), [song]);
  useDrums(startDrums);

  const { track, bars, starts, rhythmId, canPick } = useMemo(() => {
    const chosen = only < 0 ? sections : [sections[only]!];
    const sounding = chosen.flatMap((section) => section.chords);
    const shown = guitar
      ? shapesFor(song, sounding, { shift, capo, easy })
      : transposeChords(sounding, song.key, shift);
    // Picking needs to know the strings of every chord.
    const canPick = !guitar || shown.every(hasShape);
    const rhythmId = isPicking(chosenRhythm) && !canPick ? 'hold' : chosenRhythm;
    const played = shown.map((chord) =>
      guitar
        ? { notes: withCapo(soundOf(chord), capo) }
        : { notes: rightHand(chord).notes, bass: bass ? leftHand(chord) : undefined },
    );
    return {
      bars: shown,
      starts: firstBars(chosen),
      rhythmId,
      canPick,
      track: {
        instrument,
        beatsPerBar,
        events: guitar && isPicking(rhythmId)
          ? pickingEvents(shown.map(shapeOf), rhythmId, beatsPerBar, capo)
          : !guitar && rhythmId === 'broken'
            ? brokenEvents(played, beatsPerBar)
            : eventsFor(played, rhythm(rhythmId, beatsPerBar), beatsPerBar, guitar),
      } satisfies Track,
    };
  }, [song, instrument, guitar, sections, only, shift, capo, easy, bass, chosenRhythm, beatsPerBar]);
  useTrack(track, bpm);

  // Left and right arrows choose a section, unless a control is using them.
  useEffect(() => {
    const onKey = ({ key, target }: KeyboardEvent) => {
      if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
      if ((target as Element).closest('input, select, textarea, dialog')) return;
      const last = sections.length - 1;
      if (last > 0) setOnly((now) => Math.max(-1, Math.min(last, now + (key === 'ArrowRight' ? 1 : -1))));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sections]);

  // A new key may have no diagrams for the capo as it is. Then the song moves to a fret that has.
  const keepCapo = (nextShift: number, nextEasy: boolean) => {
    if (capoChoices(song, nextShift, nextEasy, hasShape).includes(capo)) return;
    setCapo(suggestCapo(song, nextShift, nextEasy, { hasShape, isBarre }) ?? 0);
  };
  const changeKey = (nextShift: number) => {
    setShift(nextShift);
    if (guitar) keepCapo(nextShift, easy);
  };
  const changeEasy = (nextEasy: boolean) => {
    setEasy(nextEasy);
    keepCapo(shift, nextEasy);
  };

  const joinRecording = (event: MouseEvent) => {
    stop();
    openOutput(); // Now, so that the first tap is timed well.
    event.currentTarget.closest('dialog')?.close();
    // A guitar starts in the key of the recording. A piano may have a transpose button instead.
    if (guitar) changeKey(0);
    setRecording('on');
  };
  const leaveRecording = () => {
    stop();
    setBpm(getState().bpm); // The speed of the recording, if practice can go that fast.
    setRecording('left');
  };

  const top = guitar ? 0 : Math.max(midi('E5'), ...bars.flatMap((name) => rightHand(name).notes.map(midi)));
  const highest = noteFromMidi(isBlackKey(noteFromMidi(top)) ? top + 1 : top);
  // How far the keyboard must be raised for these keys to match the recording.
  const toRecording = ((((-shift + 6) % 12) + 12) % 12) - 6;
  const keys = keyChoices(song);
  // Offer easier shapes only when they would change something.
  const shapes = (simple: boolean) =>
    guitarShapesFor(song, Object.values(song.progressions).flat(), { shift, capo, easy: simple }, hasShape)?.join();
  const hasEasier = shapes(true) !== shapes(false);


  const rhythmSelect = (chip?: boolean) => (
    <Select label="Rhythm" chip={chip} value={rhythmId} onChange={(value) => setRhythmId(value as RhythmId)}>
      {rhythmNames[instrument].filter(([id]) => canPick || !isPicking(id)).map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </Select>
  );
  const keySelect = (chip?: boolean) => (
    <Select
      label={guitar ? 'Key it sounds in' : 'Key to play in'}
      chip={chip}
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
  );
  // Turning the capo off keeps the key, so the shapes change.
  const missing = guitar ? missingWithoutCapo(song, shift, easy, hasShape) : [];
  const suggested = guitar ? suggestCapo(song, shift, easy, { hasShape, isBarre }) : undefined;
  const stuck = capo > 0 ? missing.length > 0 : suggested === undefined;
  const capoSwitch = (className?: string, withFret?: boolean) =>
    guitar && (
      <Switch on={capo > 0} onChange={(on) => setCapo(on ? suggested! : 0)} disabled={stuck} className={className}>
        With capo{withFret && capo > 0 && <span className="block">on fret {capo}</span>}
      </Switch>
    );
  const capoSelect = (chip?: boolean) =>
    guitar &&
    capo > 0 && (
      <Select label="Capo" chip={chip} value={capo} onChange={(value) => setCapo(Number(value))}>
        {[...new Set([...capoChoices(song, shift, easy, hasShape), capo])].sort((a, b) => a - b).map(
          (fret) =>
            fret > 0 && (
              <option key={fret} value={fret}>
                Fret {fret}
              </option>
            ),
        )}
      </Select>
    );

  const setUp = useSetUp(
    <>
      {song.links.recording && !following && (
        <div>
          <button type="button" onClick={joinRecording} className="btn btn-quiet w-full">
            <Icon name="sound" />
            Play with the recording
          </button>
          <p className="mt-2 text-muted">
            Play it on another device or in another window. The app stays silent, and you tap to keep the chords in time.
          </p>
        </div>
      )}
      <div className="grid gap-4 min-[24rem]:grid-cols-2">
        {rhythmSelect()}
        {!following && <DrumSelect />}
        {keySelect()}
        {capoSelect()}
      </div>
      {guitar && (
        <div>
          {capoSwitch()}
          <p className="text-muted">
            {stuck
              ? capo > 0
                ? `This key needs a capo. The app has no picture yet for ${missing.join(' or ')} without one.`
                : 'The app has no pictures for this key with a capo.'
              : 'The song sounds the same with or without it. Only the shapes change.'}
          </p>
        </div>
      )}
      {song.bpm !== null && !following && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Speed compared with the song">
          {[50, 75, 100].map((percent) => (
            <button
              key={percent}
              type="button"
              onClick={() => setBpm((bpm * percent) / 100)}
              className="btn btn-quiet min-h-12 grow px-4 text-base"
            >
              {percent === 100 ? 'Full speed' : `${percent}%`}
            </button>
          ))}
        </div>
      )}
      <div>
        {((guitar && hasEasier) || !guitar) && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
            <input
              type="checkbox"
              checked={guitar ? easy : bass}
              onChange={(e) => (guitar ? changeEasy(e.target.checked) : setBass(e.target.checked))}
              className="size-6 shrink-0 accent-(--text)"
            />
            {guitar ? 'Use easier chord shapes' : 'Add left-hand bass notes'}
          </label>
        )}
        {!following && <ClickBox />}
      </div>
      {!guitar && (
        <p>
          {toRecording === 0
            ? 'This matches the key of the recording.'
            : `To match the recording, set your keyboard’s transpose button to ${signed(toRecording)}.`}
        </p>
      )}
      {song.rights.basis !== 'original' && (
        <p className="text-muted">The rhythms and drums are ours, for practice. The recording may use others.</p>
      )}
    </>,
  );

  const inKey = `Playing in ${keys.find((key) => key.shift === shift)!.name}`;
  const note =
    following && toRecording !== 0
      ? guitar
        ? `${inKey}. The recording is in ${song.key}.`
        : `Set your keyboard’s transpose to ${signed(toRecording)}.`
      : !guitar && shift !== 0 && inKey;

  return (
    <>
      <ChordScreen
        track={track}
        bars={bars}
        rhythm={rhythmId}
        piano={guitar ? undefined : { handOf, from: 'C4', to: highest, bassOf: bass ? leftHand : undefined }}
        page={Boolean(title)}
        head={
          <div className="flex items-center gap-2">
            {title}
            <button
              type="button"
              onClick={setUp.open}
              className={`ml-auto min-h-11 shrink-0 cursor-pointer px-2 font-bold underline underline-offset-4 ${
                title ? 'short:hidden roomy:hidden' : ''
              }`}
            >
              Set up
            </button>
          </div>
        }
        parts={
          sections.length > 1
            ? ({ bar, inBar, playing }) => {
                const part = starts.findLastIndex(({ first }) => first <= bar);
                const current = only < 0 ? part : only;
                return (
                  <SongParts
                    parts={sections.map(({ label, chords }) => ({ label, bars: chords.length }))}
                    current={current}
                    progress={
                      playing ? (bar - starts[part]!.first + inBar / beatsPerBar) / sections[current]!.chords.length : 0
                    }
                    only={only}
                    onChoose={setOnly}
                  />
                );
              }
            : undefined
        }
        note={note ? () => note : undefined}
        // A phone held sideways has no room for it beside the taps. It is also in Set up.
        choice={capoSwitch(`justify-end short:gap-1.5 ${following ? 'short:hidden' : ''}`, true)}
        choices={
          title && (
            <>
              <button
                type="button"
                onClick={setUp.open}
                className="ml-auto hidden min-h-11 cursor-pointer font-bold short:order-last underline underline-offset-4 short:block"
              >
                Set up
              </button>
              <div className="ml-auto hidden grow basis-0 flex-wrap items-center justify-end gap-2.5 roomy:flex">
                {rhythmSelect(true)}
                {!following && <DrumSelect chip />}
                {capoSwitch('min-h-14 rounded-xl bg-tint px-4 font-bold')}
                {capoSelect(true)}
                {keySelect(true)}
                <button type="button" onClick={setUp.open} className="btn btn-quiet min-h-14 px-4 text-base">
                  Set up
                </button>
              </div>
            </>
          )
        }
        controls={
          following ? (
            <FollowControls recording={song.links.recording!} songBpm={song.bpm} onLeave={leaveRecording} />
          ) : (
            <PlayerControls page={Boolean(title)} songBpm={song.bpm} click={false} focus={recording === 'left'} />
          )
        }
      />
      {setUp.panel}
      {sheet && (
        <div className="mx-auto max-w-2xl px-safe pt-5">
          <Sheet
            lines={sheet}
            show={(chord) =>
              guitar ? shapesFor(song, [chord], { shift, capo, easy })[0]! : transposeChords([chord], song.key, shift)[0]!
            }
          />
        </div>
      )}
    </>
  );
}
