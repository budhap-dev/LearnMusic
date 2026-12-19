import { setPreferences, usePreferences } from '../../storage/preferences.ts';
import { GuitarIcon, PianoIcon } from './icons.tsx';
import { RadioGroup } from './RadioGroup.tsx';

const instruments = [
  { value: 'guitar', label: 'Guitar', icon: <GuitarIcon /> },
  { value: 'piano', label: 'Piano', icon: <PianoIcon /> },
] as const;

export function InstrumentSwitch() {
  const { instrument } = usePreferences();
  return (
    <RadioGroup
      legend="Instrument"
      hideLegend
      options={instruments}
      value={instrument}
      onChange={(value) => setPreferences({ instrument: value })}
    />
  );
}
