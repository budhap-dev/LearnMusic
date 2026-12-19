import { useEffect, useRef, useState } from 'react';
import type { ChordChart, Visual } from '../../../content/schema.ts';
import { playNow } from '../../audio/transport.ts';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { describeVoicing } from '../../diagrams/describe.ts';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Hand } from '../../diagrams/Hand.tsx';
import { Keyboard } from '../../diagrams/Keyboard.tsx';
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
      className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-5 font-bold text-on-accent"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5v5h3.5l5 4v-13l-5 4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
      </svg>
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

/** The content checks make sure that the song exists and is a chord chart. */
const chartOf = (id: string) => songs.find((song) => song.id === id) as ChordChart;

type Of<T extends Visual['type']> = Extract<Visual, { type: T }>;

function GuitarChord({ chord }: Of<'chord'>) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const [strings, flash] = useFlash<number[]>();
  const shape = shapeOf(chord);
  const played = [6, 5, 4, 3, 2, 1].filter((string) => shape.frets[6 - string] !== 'x');
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-5xl font-bold">{chord}</p>
      <ChordDiagram shape={shape} activeStrings={strings ?? []} leftHanded={leftHanded} className="w-56" />
      <HearButton
        onClick={() => {
          playNow('guitar', shapeNotes(shape.frets), 'down');
          flash(played);
        }}
      >
        Hear it
      </HearButton>
    </div>
  );
}

function PianoChord({ chord, hand }: Of<'chord'>) {
  const [on, flash] = useFlash<boolean>();
  const voicing = voicingOf(chord, hand);
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-5xl font-bold">{chord}</p>
      <Keyboard
        from={hand === 'left' ? 'C3' : 'C4'}
        to={hand === 'left' ? 'B3' : 'E5'}
        description={describeVoicing(voicing)}
        marks={voicing.notes.map((note, i) => ({ note, hand, finger: voicing.fingers[i], active: Boolean(on) }))}
        className="w-full max-w-lg"
      />
      <HearButton
        onClick={() => {
          playNow('piano', voicing.notes);
          flash(true);
        }}
      >
        Hear it
      </HearButton>
    </div>
  );
}

function FretNotes({ notes }: Of<'fretboard'>) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const [active, flash] = useFlash<number>();
  return (
    <div className="space-y-3">
      <Fretboard
        leftHanded={leftHanded}
        description={notes
          .map(({ string, fret }) => `${pitchClass(noteAt(string, fret))}: string ${string}, ${fret === 0 ? 'open' : `fret ${fret}`}`)
          .join('; ')}
        notes={notes.map((note, i) => ({ ...note, active: i === active }))}
        className="mx-auto w-full max-w-lg"
      />
      <ul className="flex flex-wrap justify-center gap-2">
        {notes.map((note, i) => (
          <li key={i}>
            <HearButton
              onClick={() => {
                playNow('guitar', [noteAt(note.string, note.fret)]);
                flash(i);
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

function Keys({ from, to, marks, names }: Of<'keyboard'>) {
  const [active, flash] = useFlash<string>();
  const marked = marks.map((mark) => ({ ...mark, active: mark.note === active }));
  const extra = active && !marks.some(({ note }) => note === active) ? [{ note: active, active: true }] : [];
  return (
    <Keyboard
      from={from}
      to={to}
      names={names}
      description="Keys you can press"
      marks={[...marked, ...extra]}
      onPress={(note) => {
        playNow('piano', [note]);
        flash(note);
      }}
      className="mx-auto w-full max-w-lg"
    />
  );
}

/** The one main picture of a step. */
export function StepVisual({ show, instrument }: { show: Visual; instrument: Instrument }) {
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
      return <Keys {...show} />;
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
