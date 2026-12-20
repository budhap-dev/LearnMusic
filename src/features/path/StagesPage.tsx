import { Page } from '../../app/components/Page.tsx';
import { usePreferences } from '../../storage/preferences.ts';
import { useProgress } from '../../storage/progress.ts';
import { StageList } from './StageList.tsx';
import { currentStage, pathFor } from './steps.ts';

/** The whole course. */
export function StagesPage() {
  const { instrument } = usePreferences();
  const { done } = useProgress();
  const path = pathFor(instrument);
  return (
    <Page title="All stages" className="max-w-xl space-y-6">
      <div className="-mx-2 md:mx-0">
        <StageList path={path} done={done} current={currentStage(path, done).stage} />
      </div>
    </Page>
  );
}
