import { Page } from '../../app/components/Page.tsx';
import { usePreferences } from '../../storage/preferences.ts';
import { StringButtons } from '../lesson/StringButtons.tsx';
import { Tuner } from './Tuner.tsx';

export function ToolsPage() {
  const { instrument } = usePreferences();
  return (
    <Page title="Tools">
      {instrument === 'guitar' ? (
        <>
          <section aria-labelledby="tuner" className="space-y-4">
            <h2 id="tuner">
              Guitar tuner
            </h2>
            {/* Hidden while listening, because the tuner would hear the app's own notes. */}
            <Tuner
              whileOff={
                <div className="space-y-3 pt-4">
                  <h2>Tune by ear</h2>
                  <p>Tap a string, then turn the peg until yours sounds the same.</p>
                  <StringButtons />
                </div>
              }
            />
          </section>
        </>
      ) : (
        <p>A digital piano never needs tuning, and an acoustic one needs a professional. The guitar tuner is here when you switch to guitar.</p>
      )}
      <p>A metronome and a chord finder will come here later.</p>
    </Page>
  );
}
