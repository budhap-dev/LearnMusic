import { playSample } from '../../audio/output.ts';
import { setPreferences, usePreferences } from '../../storage/preferences.ts';
import { RadioGroup } from './RadioGroup.tsx';

const instruments = [
  { value: 'guitar', label: 'Guitar' },
  { value: 'piano', label: 'Piano' },
] as const;

/** Guitar or piano. Each press plays a very short note on that instrument. */
export function InstrumentSwitch() {
  const { instrument } = usePreferences();
  return (
    <RadioGroup
      legend="Instrument"
      hideLegend
      onLane
      options={instruments}
      value={instrument}
      onChange={(value) => {
        setPreferences({ instrument: value });
        playSample(value);
      }}
    />
  );
}
