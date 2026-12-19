import { setPreferences, usePreferences } from '../../storage/preferences.ts';
import { Icon } from './icons.tsx';
import { RadioGroup } from './RadioGroup.tsx';

const instruments = [
  { value: 'guitar', label: 'Guitar', icon: <Icon name="guitar" /> },
  { value: 'piano', label: 'Piano', icon: <Icon name="piano" /> },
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
