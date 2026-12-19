import { setPreferences, usePreferences } from '../../storage/preferences.ts';
import { RadioGroup } from './RadioGroup.tsx';

const instruments = [
  { value: 'guitar', label: 'Guitar' },
  { value: 'piano', label: 'Piano' },
] as const;

export function InstrumentSwitch() {
  const { instrument } = usePreferences();
  return (
    <RadioGroup
      legend="Instrument"
      hideLegend
      onLane
      options={instruments}
      value={instrument}
      onChange={(value) => setPreferences({ instrument: value })}
    />
  );
}
