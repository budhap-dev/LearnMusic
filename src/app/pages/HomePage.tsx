import { usePreferences } from '../../storage/preferences.ts';
import { Page } from '../components/Page.tsx';

export function HomePage() {
  const { instrument } = usePreferences();
  return (
    <Page title={`Learn ${instrument}`}>
      <p>We are still building the lessons. They will start here.</p>
    </Page>
  );
}
