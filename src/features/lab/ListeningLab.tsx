import { useMemo, useState } from 'react';
import { Icon } from '../../app/components/icons.tsx';
import { Page } from '../../app/components/Page.tsx';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Keys } from '../../diagrams/Keys.tsx';
import { pitchClass } from '../../music/notes.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { partNames, promptsFor, report, tally, verdictFor, type PartId, type Prompt, type Result } from './listening.ts';
import { useListening } from '../listen/useListening.ts';

const partIds = Object.keys(partNames) as PartId[];

const pitchOrChord = ({ part, wanted }: Result) => (part === 'notes' ? pitchClass(wanted) : wanted);

function Picture({ prompt, leftHanded }: { prompt: Prompt; leftHanded: boolean }) {
  const { place, shape, keys } = prompt;
  if (shape) return <ChordDiagram shape={shape} leftHanded={leftHanded} className="mx-auto max-h-72 w-full" />;
  if (place) {
    return <Fretboard notes={[place]} leftHanded={leftHanded} description={`${prompt.title}: ${prompt.how}`} className="w-full" />;
  }
  return (
    <Keys
      from={keys![0]!.note.endsWith('3') ? 'C3' : 'C4'}
      to="E5"
      marks={keys!.map((key) => ({ ...key, active: key.finger === undefined }))}
      description={`Keys to press: ${keys!.map(({ note }) => pitchClass(note)).join(', ')}`}
      className="w-full"
    />
  );
}

function Results({ results, instrument, sampleRate }: { results: Result[]; instrument: Instrument; sampleRate: number }) {
  const [message, setMessage] = useState('');
  const text = report(results, instrument, sampleRate);

  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setMessage('Copied. Paste it into your message.'),
      () => setMessage('The browser did not allow copying. Save it to a file instead.'),
    );
  const save = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    link.download = `listening-trial-${instrument}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
    setMessage('Saved to your downloads.');
  };

  return (
    <section aria-labelledby="results" className="space-y-4">
      <h2 id="results">Results so far</h2>
      {partIds.map((part) => {
        const { played, matched, unsure, missed, fooled, checks } = tally(results, part, instrument);
        if (played === 0) return null;
        const slips = part === 'slips';
        return (
          <div key={part} className="card p-4">
            <h3 className="font-sans text-base font-bold font-stretch-normal">{partNames[part]}</h3>
            <ul className="list-disc pl-6">
              <li>
                {slips ? `Noticed the wrong finger: ${missed} of ${played}` : `Recognised: ${matched} of ${played}`}
              </li>
              <li>Not sure: {unsure}</li>
              <li>{slips ? `Accepted it as right: ${matched}` : `Said it was wrong when it was right: ${missed}`}</li>
              {!slips && (
                <li>
                  Would have accepted the wrong {part === 'notes' ? 'note' : 'chord'}: {fooled} of {checks} checks
                </li>
              )}
            </ul>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => void copy()} className="btn btn-primary">
          Copy the results
        </button>
        <button type="button" onClick={save} className="btn btn-quiet">
          <Icon name="save" />
          Save to a file
        </button>
      </div>
      <p role="status" className="min-h-6 font-semibold">
        {message}
      </p>
      <p className="text-muted">The results are numbers only, such as how strongly each note sounded. They hold no sound.</p>
    </section>
  );
}

function Trial({ instrument }: { instrument: Instrument }) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const prompts = useMemo(() => promptsFor(instrument), [instrument]);
  /** One for each prompt so far. Null when it was skipped. */
  const [answers, setAnswers] = useState<(Result | null)[]>([]);
  const prompt = prompts[answers.length];
  const results = answers.filter((answer) => answer !== null);

  const { status, on, sampleRate, meter, start, stop } = useListening(
    prompt ? (prompt.part === 'notes' ? 'note' : 'chord') : null,
    (heard) => {
      if (prompt) setAnswers([...answers, { part: prompt.part, play: prompt.play, wanted: prompt.wanted, heard }]);
    },
  );

  const last = answers.at(-1);
  const inPart = prompt ? prompts.filter(({ part }) => part === prompt.part) : [];
  const numberInPart = prompt ? answers.length - prompts.findIndex(({ part }) => part === prompt.part) + 1 : 0;

  return (
    <>
      {!on && (
        <div className="space-y-3">
          <p>
            This finds out how well the app can hear a real {instrument}. It shows {prompts.length} things to play, one at
            a time, and takes about five minutes. Sound stays on this device and is never recorded.
          </p>
          <ul className="list-disc pl-6">
            <li>Tune first, and choose a quiet room.</li>
            <li>Put the device where it would be in a lesson, such as on a music stand.</li>
            <li>Play each thing once, let it ring for a second, then stop the {instrument === 'guitar' ? 'strings' : 'keys'}.</li>
          </ul>
          {status === 'missing' ? (
            <p className="card p-4 font-semibold">
              No microphone was found. Check that one is connected, and that the address of this page starts with https.
            </p>
          ) : (
            prompt && (
              <button type="button" onClick={() => void start()} disabled={status === 'asking'} className="btn btn-primary min-h-14">
                <Icon name="microphone" />
                {status === 'asking' ? 'Waiting for the microphone…' : answers.length > 0 ? 'Carry on' : 'Start the trial'}
              </button>
            )
          )}
          {status === 'refused' && (
            <p role="alert" className="font-semibold">
              The app could not use the microphone. Allow it in your browser’s settings for this page, then try again.
            </p>
          )}
        </div>
      )}

      {on && prompt && (
        <section aria-labelledby="now" className="space-y-3">
          <p className="font-semibold">
            {partNames[prompt.part]}, {numberInPart} of {inPart.length}
          </p>
          <div className="flex min-h-20 flex-wrap items-baseline gap-x-4">
            <h2 id="now" className="text-5xl">
              {prompt.title}
            </h2>
            <p className="text-lg">{prompt.how}</p>
          </div>
          <div className="max-md:-mx-4">
            <Picture prompt={prompt} leftHanded={leftHanded} />
          </div>
          <div aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-tint">
            <div ref={meter} className="h-full origin-left scale-x-0 bg-text" />
          </div>
          <p role="status" className="min-h-14 text-lg font-bold">
            {status === 'room'
              ? 'Stay quiet for a second. The app is listening to the room.'
              : status === 'hearing'
                ? 'Listening…'
                : `${last ? `Checked for ${pitchOrChord(last)}: ${verdictFor(last.wanted, last.heard)}. ` : ''}Play it now.`}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={answers.length === 0} onClick={() => setAnswers(answers.slice(0, -1))} className="btn btn-quiet text-base">
              <Icon name="again" />
              Do the last one again
            </button>
            <button type="button" onClick={() => setAnswers([...answers, null])} className="btn btn-quiet text-base">
              Skip
            </button>
            <button type="button" onClick={stop} className="min-h-11 px-3 font-semibold underline">
              Stop and see the results
            </button>
          </div>
        </section>
      )}

      {!on && results.length > 0 && <Results results={results} instrument={instrument} sampleRate={sampleRate} />}
    </>
  );
}

/** A trial on real instruments, to decide what the app can listen to in lessons. Not in the navigation. */
export function ListeningLab() {
  const { instrument } = usePreferences();
  return (
    <Page title="Listening trial">
      <Trial key={instrument} instrument={instrument} />
    </Page>
  );
}
