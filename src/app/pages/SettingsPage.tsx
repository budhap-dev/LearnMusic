import { setPreferences, usePreferences } from '../../storage/preferences.ts';
import { ProgressFile } from '../../features/settings/ProgressFile.tsx';
import { APP_NAME } from '../name.ts';
import { useOffline } from '../offline.ts';
import { Page } from '../components/Page.tsx';
import { RadioGroup } from '../components/RadioGroup.tsx';
import { ThemePicker } from '../components/ThemePicker.tsx';
import { Icon } from '../components/icons.tsx';

const modes = [
  { value: 'system', label: 'Same as device', icon: <Icon name="device" /> },
  { value: 'light', label: 'Light', icon: <Icon name="sun" /> },
  { value: 'dark', label: 'Dark', icon: <Icon name="moon" /> },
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
  const { ready } = useOffline();
  return (
    <Page title="Settings">
      <ThemePicker />
      <RadioGroup
        legend="Light or dark"
        options={modes}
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
      <section className="space-y-1">
        <h2 className="font-sans text-base font-semibold">Without a connection</h2>
        <p className="text-muted">
          {ready
            ? `${APP_NAME} is saved on this device and opens without a connection. Written music is saved the first time you open a full score.`
            : `${APP_NAME} is not saved on this device yet. It saves itself after the first visit, if the browser allows it.`}
        </p>
      </section>
      <p className="text-sm text-muted">
        Scores are drawn by{' '}
        <a className="underline" href="https://github.com/CoderLine/alphaTab">
          alphaTab
        </a>{' '}
        (
        <a className="underline" href="/licenses/alphatab.txt">
          MPL 2.0 licence
        </a>
        ) with the Bravura font (
        <a className="underline" href="/licenses/bravura.txt">
          OFL 1.1 licence
        </a>
        ).
      </p>
    </Page>
  );
}
