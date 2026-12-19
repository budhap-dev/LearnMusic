import { useState } from 'react';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { guitarShapes } from '../../generated/content.ts';
import { noteAt } from '../../music/guitar.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { Page } from '../components/Page.tsx';

/** Every diagram in one place, for checking them by eye. */
export function LabPage() {
  const leftHanded = usePreferences().guitarHand === 'left';
  const [pressed, setPressed] = useState<{ string: number; fret: number }>();

  return (
    <Page title="Lab">
      <h2 className="text-xl">Chord diagrams</h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {guitarShapes.map((shape) => (
          <li key={shape.chord} className="rounded-xl bg-surface p-2 text-center">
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
    </Page>
  );
}
