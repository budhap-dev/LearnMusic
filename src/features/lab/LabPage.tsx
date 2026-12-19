import { useState } from 'react';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Hand } from '../../diagrams/Hand.tsx';
import { Keyboard } from '../../diagrams/Keyboard.tsx';
import { describeVoicing } from '../../diagrams/describe.ts';
import { guitarShapes, pianoVoicings } from '../../generated/content.ts';
import { noteAt } from '../../music/guitar.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { Page } from '../../app/components/Page.tsx';
import { TimingLab } from './TimingLab.tsx';

/** Every diagram in one place, for checking them by eye. */
export function LabPage() {
  const leftHanded = usePreferences().guitarHand === 'left';
  const [pressed, setPressed] = useState<{ string: number; fret: number }>();

  const [key, setKey] = useState<string>();

  return (
    <Page title="Lab">
      <TimingLab />

      <h2 className="text-xl">Chord diagrams</h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {guitarShapes.map((shape) => (
          <li key={shape.chord} className="card p-2 text-center">
            <span className="text-2xl font-bold">{shape.chord}</span>
            <ChordDiagram shape={shape} leftHanded={leftHanded} className="w-full" />
          </li>
        ))}
      </ul>

      <h2 className="text-xl">Fretboard</h2>
      <Fretboard
        className="w-full"
        leftHanded={leftHanded}
        description="Guitar neck. Press a place to see its note."
        notes={pressed ? [{ ...pressed, active: true, label: noteAt(pressed.string, pressed.fret) }] : []}
        onPress={(string, fret) => setPressed({ string, fret })}
      />

      <h2 className="text-xl">Keyboard</h2>
      <Keyboard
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
          <li key={voicing.chord} className="card p-3 text-center">
            <span className="text-2xl font-bold">{voicing.chord}</span>
            <Keyboard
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

      <h2 className="text-xl">Hands</h2>
      <div className="grid grid-cols-2 gap-4">
        <Hand className="w-full" hand="left" instrument="piano" />
        <Hand className="w-full" hand="right" instrument="piano" active={[1]} />
        <Hand className="w-full" hand="left" instrument="guitar" active={[2, 3]} />
        <Hand className="w-full" hand="right" instrument="guitar" />
      </div>
    </Page>
  );
}
