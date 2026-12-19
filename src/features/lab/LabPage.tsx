import { useState } from 'react';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { ChordName } from '../../diagrams/ChordName.tsx';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Hand } from '../../diagrams/Hand.tsx';
import { Keys } from '../../diagrams/Keys.tsx';
import { InlayShape, Neck } from '../../diagrams/Neck.tsx';
import { describeVoicing } from '../../diagrams/describe.ts';
import { guitarShapes, pianoVoicings } from '../../generated/content.ts';
import { noteAt } from '../../music/guitar.ts';
import { usePreferences, type Palette } from '../../storage/preferences.ts';
import { themes } from '../../app/themes.ts';
import { Page } from '../../app/components/Page.tsx';
import { shapeOf, voicingOf } from '../chords.ts';
import { TimingLab } from './TimingLab.tsx';

/** Every diagram in one place, for checking them by eye. */
export function LabPage() {
  const leftHanded = usePreferences().guitarHand === 'left';
  const [pressed, setPressed] = useState<{ string: number; fret: number }>();

  const [key, setKey] = useState<string>();

  return (
    <Page title="Lab">
      <TimingLab />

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

      <h2>Fretboard</h2>
      <Fretboard
        className="w-full"
        leftHanded={leftHanded}
        description="Guitar neck. Press a place to see its note."
        notes={pressed ? [{ ...pressed, active: true, label: noteAt(pressed.string, pressed.fret) }] : []}
        onPress={(string, fret) => setPressed({ string, fret })}
      />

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
