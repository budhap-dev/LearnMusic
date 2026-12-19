import { setPreferences, usePreferences, type Palette } from '../../storage/preferences.ts';
import { ProgressFile } from '../../features/settings/ProgressFile.tsx';
import { Page } from '../components/Page.tsx';
import { RadioGroup } from '../components/RadioGroup.tsx';

const themes = [
  { value: 'system', label: 'Same as device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

/** The theme's guitar and piano colours. */
const Swatch = ({ palette }: { palette: Palette }) => (
  <span aria-hidden="true" data-palette={palette} className="flex rounded-full border-2 border-surface">
    <span className="h-6 w-3 rounded-l-full bg-guitar" />
    <span className="h-6 w-3 rounded-r-full bg-piano" />
  </span>
);

const palettes = (
  [
    ['classic', 'Copper and ivory'],
    ['vinyl', 'Vinyl'],
    ['concert', 'Concert hall'],
    ['jazz', 'Jazz club'],
    ['festival', 'Festival'],
  ] as const
).map(([value, label]) => ({ value, label, icon: <Swatch palette={value} /> }));

const motions = [
  { value: 'system', label: 'Same as device' },
  { value: 'reduced', label: 'Reduced' },
] as const;

const hands = [
  { value: 'right', label: 'Right-handed' },
  { value: 'left', label: 'Left-handed' },
] as const;

export function SettingsPage() {
  const { theme, palette, motion, guitarHand } = usePreferences();
  return (
    <Page title="Settings">
      <RadioGroup
        legend="Light or dark"
        options={themes}
        value={theme}
        onChange={(value) => setPreferences({ theme: value })}
      />
      <RadioGroup
        legend="Colour theme"
        options={palettes}
        value={palette}
        onChange={(value) => setPreferences({ palette: value })}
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
