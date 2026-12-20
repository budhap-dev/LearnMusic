import { useEffect, useRef, useState } from 'react';
import type { ChordChart, Visual } from '../../../content/schema.ts';
import { Icon } from '../../app/components/icons.tsx';
import { playNow, pluck } from '../../audio/output.ts';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { describeVoicing } from '../../diagrams/describe.ts';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Hand } from '../../diagrams/Hand.tsx';
import { Keys } from '../../diagrams/Keys.tsx';
import { Capo, GuitarParts, GuitarPosture, PianoPosture, PressNearFret } from '../../diagrams/pictures.tsx';
import { Staff } from '../../diagrams/Staff.tsx';
import { Tab } from '../../diagrams/Tab.tsx';
import { tunes } from '../../generated/lessons.ts';
import { songs } from '../../generated/songs.ts';
import { noteAt, shapeNotes } from '../../music/guitar.ts';
import { pitchClass } from '../../music/notes.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { shapeOf, voicingOf } from '../chords.ts';
import { ChordPlayer } from '../player/ChordPlayer.tsx';
import { filled, Stage } from '../player/Stage.tsx';
import { TunePlayer } from '../player/TunePlayer.tsx';
import { ChartPlayer } from '../songs/ChartPlayer.tsx';
import { SongMap } from '../songs/SongMap.tsx';
import { Tuner } from '../tools/Tuner.tsx';
import { FindFrets, FindKeys } from './FindGame.tsx';
import { StringButtons } from './StringButtons.tsx';

function HearButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn btn-primary shrink-0 px-5 text-base whitespace-nowrap"
    >
      <Icon name="sound" />
      {children}
    </button>
  );
}

/** Highlights something for a moment after a tap. This is not musical time. */
function useFlash<T>() {
  const [value, setValue] = useState<T | null>(null);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [
    value,
    (next: T) => {
      window.clearTimeout(timer.current);
      setValue(next);
      timer.current = window.setTimeout(() => setValue(null), 900);
    },
  ] as const;
}

/** The strings that ring after a touch, and the ones that are lit for a moment. */
function useStrings() {
  const [ringing, setRinging] = useState<Partial<Record<number, number>>>({});
  const [lit, setLit] = useState<number[]>([]);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const ring = (strings: readonly number[]) => {
    setRinging((now) => ({ ...now, ...Object.fromEntries(strings.map((string) => [string, (now[string] ?? 0) + 1])) }));
    setLit((now) => [...new Set([...now, ...strings])]);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLit([]), 900);
  };
  return { ringing, lit, ring };
}

/** How tall the neck and the keys are. The step sets `--neck`. */
const NECK = 'h-(--neck)';

/** The content checks make sure that the song exists and is a chord chart. */
const chartOf = (id: string) => songs.find((song) => song.id === id) as ChordChart;

type Of<T extends Visual['type']> = Extract<Visual, { type: T }>;

function GuitarChord({ chord }: Of<'chord'>) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const { ringing, lit, ring } = useStrings();
  const shape = shapeOf(chord);
  const played = [6, 5, 4, 3, 2, 1].filter((string) => shape.frets[6 - string] !== 'x');
  return (
    <div className="space-y-3">
      <Stage height={NECK}>
        {(box, wide) => (
          <ChordDiagram
            shape={shape}
            activeStrings={lit}
            ringing={ringing}
            onPluck={(string) => {
              const fret = shape.frets[6 - string];
              if (fret === undefined || fret === 'x') return;
              pluck(noteAt(string, fret));
              ring([string]);
            }}
            leftHanded={leftHanded}
            sideways={wide}
            frets={wide ? 5 : 4}
            length={wide ? box.width : box.height}
            breadth={wide ? box.height : box.width}
            className={filled}
          />
        )}
      </Stage>
      <div className="column flex items-center gap-4">
        <HearButton
          onClick={() => {
            playNow('guitar', shapeNotes(shape.frets), 'down');
            ring(played);
          }}
        >
          Hear it
        </HearButton>
        <p className="leading-tight">Or run your thumb across the strings.</p>
      </div>
    </div>
  );
}

function PianoChord({ chord, hand }: Of<'chord'>) {
  const [on, flash] = useFlash<boolean>();
  const voicing = voicingOf(chord, hand);
  return (
    <div className="space-y-3">
      <Stage height={NECK}>
        {(box) => (
          <Keys
            from={hand === 'left' ? 'C3' : 'C4'}
            to={hand === 'left' ? 'B3' : 'E5'}
            box={box}
            description={describeVoicing(voicing)}
            marks={voicing.notes.map((note, i) => ({ note, hand, finger: voicing.fingers[i], active: Boolean(on) }))}
            className={filled}
          />
        )}
      </Stage>
      <div className="column">
        <HearButton
          onClick={() => {
            playNow('piano', voicing.notes);
            flash(true);
          }}
        >
          Hear it
        </HearButton>
      </div>
    </div>
  );
}

function FretNotes({ notes }: Of<'fretboard'>) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const { ringing, ring } = useStrings();
  const [active, flash] = useFlash<{ string: number; fret: number }>();
  const isActive = (note: { string: number; fret: number }) => note.string === active?.string && note.fret === active.fret;
  const marks = notes.map((note) => ({ ...note, active: isActive(note) }));
  return (
    <div className="space-y-3">
      <Stage height={NECK}>
        {(box) => (
          <Fretboard
            leftHanded={leftHanded}
            length={box.width}
            breadth={box.height}
            description={notes
              .map(({ string, fret }) => `${pitchClass(noteAt(string, fret))}: string ${string}, ${fret === 0 ? 'open' : `fret ${fret}`}`)
              .join('; ')}
            // Any place can be touched, as on a real neck. It shows its note for a moment.
            notes={active && !notes.some(isActive) ? [...marks, { ...active, active: true }] : marks}
            ringing={ringing}
            onPluck={(string, fret) => {
              pluck(noteAt(string, fret));
              ring([string]);
              flash({ string, fret });
            }}
            className={filled}
          />
        )}
      </Stage>
      <ul className="column flex flex-wrap gap-2">
        {notes.map((note, i) => (
          <li key={i}>
            <HearButton
              onClick={() => {
                playNow('guitar', [noteAt(note.string, note.fret)]);
                ring([note.string]);
                flash(note);
              }}
            >
              {pitchClass(noteAt(note.string, note.fret))}
            </HearButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

function KeysToPress({ from, to, marks, names }: Of<'keyboard'>) {
  const [active, flash] = useFlash<string>();
  const marked = marks.map((mark) => ({ ...mark, active: mark.note === active }));
  const extra = active && !marks.some(({ note }) => note === active) ? [{ note: active, active: true }] : [];
  return (
    <Stage height={NECK}>
      {(box) => (
        <Keys
          from={from}
          to={to}
          names={names}
          box={box}
          description="Keys you can press"
          marks={[...marked, ...extra]}
          onPress={(note) => {
            playNow('piano', [note]);
            flash(note);
          }}
          className={filled}
        />
      )}
    </Stage>
  );
}

/** These run to the edges of the screen. Everything else stays in line with the words. */
const wide: readonly Visual['type'][] = [
  'fretboard',
  'keyboard',
  'chord',
  'find-keys',
  'find-frets',
  'play-tune',
  'play-chords',
  'play-song',
];

interface Props {
  show: Visual;
  instrument: Instrument;
}

/** The one main picture of a step. */
export const StepVisual = (props: Props) =>
  wide.includes(props.show.type) ? (
    <Picture {...props} />
  ) : (
    <div className="column">
      <Picture {...props} />
    </div>
  );

function Picture({ show, instrument }: Props) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const picture = 'mx-auto w-full max-w-md';

  switch (show.type) {
    case 'picture':
      switch (show.name) {
        case 'guitar-parts':
          return <GuitarParts highlight={show.highlight} leftHanded={leftHanded} className={picture} />;
        case 'guitar-posture':
          return <GuitarPosture leftHanded={leftHanded} className={picture} />;
        case 'piano-posture':
          return <PianoPosture className={picture} />;
        case 'press-near-fret':
          return <PressNearFret leftHanded={leftHanded} className={picture} />;
        case 'capo':
          return <Capo leftHanded={leftHanded} className={picture} />;
      }
      break;
    case 'hand': {
      // A left-handed guitarist presses the strings with the right hand.
      const other = show.hand === 'left' ? 'right' : 'left';
      const hand = instrument === 'guitar' && leftHanded ? other : show.hand;
      return <Hand hand={hand} instrument={instrument} active={show.active} letters={show.letters} className="mx-auto w-64" />;
    }
    case 'strings':
      return <StringButtons />;
    case 'tuner':
      return <Tuner />;
    case 'fretboard':
      return <FretNotes {...show} />;
    case 'tab':
      return <Tab notes={show.notes} className={picture} />;
    case 'keyboard':
      return <KeysToPress {...show} />;
    case 'staff':
      return (
        <Staff
          notes={show.notes}
          showNames
          description={`Notes on the staff: ${show.notes.map(pitchClass).join(', ')}`}
          className={picture}
        />
      );
    case 'chord':
      return instrument === 'guitar' ? <GuitarChord {...show} /> : <PianoChord {...show} />;
    case 'find-keys':
      return <FindKeys {...show} />;
    case 'find-frets':
      return <FindFrets places={show.places} />;
    case 'play-tune':
      return (
        <TunePlayer
          tune={tunes.find(({ id }) => id === show.tune)!}
          bars={show.bars}
          bpm={show.bpm}
          instrument={instrument}
        />
      );
    case 'play-chords':
      return (
        <ChordPlayer
          chords={show.chords}
          hand={show.hand}
          bpm={show.bpm}
          instrument={instrument}
          rhythm={show.rhythm}
          beatsPerBar={show.beatsPerBar}
          capo={show.capo}
          quietBars={show.quietBars}
        />
      );
    case 'song-map':
      return <SongMap song={chartOf(show.song)} instrument={instrument} />;
    case 'play-song':
      return <ChartPlayer key={show.song} song={chartOf(show.song)} instrument={instrument} startRhythm={show.rhythm} />;
  }
}
