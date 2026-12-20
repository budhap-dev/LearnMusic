import { useRef } from 'react';
import { playSample } from '../../audio/output.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { repaint } from '../repaint.ts';
import { RadioGroup } from './RadioGroup.tsx';

const instruments = [
  { value: 'guitar', label: 'Guitar' },
  { value: 'piano', label: 'Piano' },
] as const;

/** Guitar or piano. Each press plays a very short note on that instrument. */
export function InstrumentSwitch() {
  const { instrument } = usePreferences();
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box}>
      <RadioGroup
        legend="Instrument"
        hideLegend
        onLane
        options={instruments}
        value={instrument}
        onChange={(value) => {
          repaint(box.current, { instrument: value });
          playSample(value);
        }}
      />
    </div>
  );
}
