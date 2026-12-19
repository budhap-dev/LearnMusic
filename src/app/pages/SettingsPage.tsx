import { setPreferences, usePreferences } from '../../storage/preferences.ts';
import { ProgressFile } from '../../features/settings/ProgressFile.tsx';
import { Page } from '../components/Page.tsx';
import { RadioGroup } from '../components/RadioGroup.tsx';

const themes = [
  { value: 'system', label: 'Same as device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

const motions = [
  { value: 'system', label: 'Same as device' },
  { value: 'reduced', label: 'Reduced' },
] as const;

const hands = [
  { value: 'right', label: 'Right-handed' },
  { value: 'left', label: 'Left-handed' },
] as const;

export function SettingsPage() {
  const { theme, motion, guitarHand } = usePreferences();
  return (
    <Page title="Settings">
      <RadioGroup
        legend="Theme"
        options={themes}
        value={theme}
        onChange={(value) => setPreferences({ theme: value })}
      />
      <RadioGroup
        legend="Movement"
        options={motions}
        value={motion}
        onChange={(value) => setPreferences({ motion: value })}
      />
      <RadioGroup
        legend="Guitar diagrams"
        options={hands}
        value={guitarHand}
        onChange={(value) => setPreferences({ guitarHand: value })}
      />
      <ProgressFile />
    </Page>
  );
}
