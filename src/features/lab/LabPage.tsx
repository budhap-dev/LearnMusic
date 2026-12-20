import { useState } from 'react';
import { Link } from 'react-router';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { ChordName } from '../../diagrams/ChordName.tsx';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Hand } from '../../diagrams/Hand.tsx';
import { Keys } from '../../diagrams/Keys.tsx';
import { Lane } from '../../diagrams/Lane.tsx';
import { ChordBox } from '../../diagrams/ChordBox.tsx';
import { InlayShape, Neck } from '../../diagrams/Neck.tsx';
import { describeVoicing } from '../../diagrams/describe.ts';
import { guitarShapes, pianoVoicings } from '../../generated/content.ts';
import { noteAt } from '../../music/guitar.ts';
import { usePreferences, type Palette } from '../../storage/preferences.ts';
import { Drawing } from '../../app/components/Drawing.tsx';
import { MOVES, themeMoves } from '../../app/components/themeMoves.tsx';
import { themes } from '../../app/themes.ts';
import { useMoment } from '../../app/useMoment.ts';
import { Page } from '../../app/components/Page.tsx';
import { shapeOf, voicingOf } from '../chords.ts';
import { SongParts } from '../player/SongParts.tsx';
import { barPattern, type RhythmId } from '../player/rhythm.ts';
import { TunerMeter } from '../../diagrams/TunerMeter.tsx';
import { StringButtons } from '../lesson/StringButtons.tsx';
import { TimingLab } from './TimingLab.tsx';

const rhythms: RhythmId[] = ['folk', 'muted', 'accents', 'pick', 'pick-flow', 'pick-pinch'];
const parts = [
  { label: 'Verse', bars: 8 },
  { label: 'Chorus', bars: 8 },
  { label: 'Outro', bars: 4 },
];

/** What a theme does on the neck, on the keys and behind the page. */
function ThemeAnimation({ id, leftHanded }: { id: Palette; leftHanded: boolean }) {
  const [moving, start] = useMoment(MOVES);
  const { drawings, move } = themes[id];
  return (
    <>
      <div className="flex items-center justify-between px-3">
        <button type="button" onClick={start} className="btn btn-primary">
          Move {themes[id].label}
        </button>
        <Drawing name={drawings[0]} className={`size-20 ${moving ? `decor ${move}` : ''}`} />
      </div>
      <Neck sideways length={390} breadth={120} head={24} frets={5} leftHanded={leftHanded} moves={moving ? themeMoves(id, 'guitar') : undefined} className="w-full" />
      <div className="flex justify-between px-3">
        <Neck length={300} breadth={132} frets={5} leftHanded={leftHanded} edges moves={moving ? themeMoves(id, 'guitar') : undefined} className="w-1/3" />
        <Keys upright to="C5" depth={150} moves={moving ? themeMoves(id, 'piano') : undefined} className="w-1/3" />
      </div>
      <Keys from="C4" to="E5" names="none" depth={130} moves={moving ? themeMoves(id, 'piano') : undefined} className="w-full" />
    </>
  );
}

/** Every diagram in one place, for checking them by eye. */
export function LabPage() {
  const leftHanded = usePreferences().guitarHand === 'left';
  const [pressed, setPressed] = useState<{ string: number; fret: number }>();

  const [key, setKey] = useState<string>();
  const [part, setPart] = useState(-1);

  return (
    <Page title="Lab">
      <Link to="/lab/listening" className="btn btn-quiet">
        Listening trial
      </Link>
      <TimingLab />

      <h2>The parts of a song</h2>
      <SongParts parts={parts} current={Math.max(0, part)} progress={0.4} only={part} onChoose={setPart} />

      <h2>The lane with each kind of rhythm</h2>
      {rhythms.map((id) => (
        <Lane
          key={id}
          items={[{ beat: 0, length: 4, label: 'Am' }]}
          length={4}
          beatsPerBar={4}
          beat={1}
          pattern={barPattern(id, 4, shapeOf('Am'))}
          description="Chords in order: Am"
        />
      ))}

      <h2>The neck and the keys in every theme</h2>
      <ul className="grid gap-6 md:grid-cols-2">
        {(Object.keys(themes) as Palette[]).map((id) => (
          <li key={id} data-palette={id} className="space-y-3 rounded-xl bg-linear-160 from-bg to-bg-2 py-3 text-text">
            <p className="px-3 font-semibold">{themes[id].label}</p>
            <InlayShape value={themes[id].inlay}>
              <ChordDiagram
                shape={shapeOf('G')}
                activeStrings={[5, 4]}
                leftHanded={leftHanded}
                sideways
                length={390}
                breadth={150}
                frets={5}
                className="w-full"
              />
              <div className="flex items-start justify-between px-3">
                <Neck length={300} breadth={132} head={0} frets={12} leftHanded={leftHanded} edges className="w-1/4" />
                <ChordDiagram shape={shapeOf('Bm')} leftHanded={leftHanded} className="w-1/3" />
                <Keys upright to="E4" depth={150} names="all" marks={[{ note: 'C4', done: true }, { note: 'E4', active: true }]} className="w-1/3" />
              </div>
            </InlayShape>
            <Keys from="C4" to="E5" marks={voicingOf('G', 'right').notes.map((note, i) => ({ note, finger: voicingOf('G', 'right').fingers[i] }))} className="w-full" />
            <ThemeAnimation id={id} leftHanded={leftHanded} />
          </li>
        ))}
      </ul>

      <h2>Chord diagrams</h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {guitarShapes.map((shape) => (
          <li key={shape.chord} className="space-y-2 text-center">
            <ChordName className="text-3xl">{shape.chord}</ChordName>
            <ChordDiagram shape={shape} leftHanded={leftHanded} className="w-full" />
          </li>
        ))}
      </ul>

      <h2>The next chord</h2>
      <div className="flex flex-wrap gap-4">
        {guitarShapes.map((shape) => (
          <ChordBox key={`${shape.chord} ${shape.name}`} shape={shape} leftHanded={leftHanded} className="w-20" />
        ))}
      </div>

      <h2>Fretboard</h2>
      <Fretboard
        className="w-full"
        leftHanded={leftHanded}
        description="Guitar neck. Press a place to see its note."
        notes={pressed ? [{ ...pressed, active: true, label: noteAt(pressed.string, pressed.fret) }] : []}
        onPress={(string, fret) => setPressed({ string, fret })}
      />

      <h2>The open strings and the tuner</h2>
      <StringButtons />
      <div className="ground grid gap-4 p-4 sm:grid-cols-2">
        <TunerMeter cents={-30} inTune={false} />
        <TunerMeter cents={2} inTune />
      </div>

      <h2>Keys</h2>
      <Keys
        className="w-full"
        from="C4"
        to="C5"
        names="all"
        description="One octave of keys. Press a key to see it move."
        marks={key ? [{ note: key, active: true }] : []}
        onPress={setKey}
      />
      <ul className="grid gap-4 sm:grid-cols-2">
        {pianoVoicings.filter(({ hand }) => hand === 'right').map((voicing) => (
          <li key={voicing.chord} className="space-y-2 text-center">
            <ChordName className="text-3xl">{voicing.chord}</ChordName>
            <Keys
              className="w-full"
              from="C4"
              to="E5"
              description={describeVoicing(voicing)}
              marks={voicing.notes.map((note, i) => ({
                note,
                finger: voicing.fingers[i],
                hand: voicing.hand,
              }))}
            />
          </li>
        ))}
      </ul>

      <h2>Hands</h2>
      <div className="grid grid-cols-2 gap-4">
        <Hand className="w-full" hand="left" instrument="piano" />
        <Hand className="w-full" hand="right" instrument="piano" active={[1]} />
        <Hand className="w-full" hand="left" instrument="guitar" active={[2, 3]} />
        <Hand className="w-full" hand="right" instrument="guitar" />
      </div>
    </Page>
  );
}
