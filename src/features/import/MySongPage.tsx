import { useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAsk } from '../../app/components/Ask.tsx';
import { setPageTitle } from '../../app/name.ts';
import { NotFoundPage } from '../../app/pages/NotFoundPage.tsx';
import { removeImport, useImports, type ImportedFile } from '../../storage/imports.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { ScorePlayer } from '../score/ScorePlayer.tsx';
import { ChartPlayer } from '../songs/ChartPlayer.tsx';
import { SongTitle } from '../songs/SongTitle.tsx';
import { arrangeFor, canEngrave, type Melody } from './musicxml.ts';
import { openText, type Opened } from './read.ts';

function open(file: ImportedFile): Opened | null {
  try {
    return openText(file);
  } catch {
    return null; // It was readable when it was added, so an older version of the app kept it.
  }
}

/** What moving the notes to the neck did to them. */
function octavesInWords(octaves: number): string[] {
  if (octaves === 0) return [];
  const many = Math.abs(octaves);
  return [`On guitar, the notes are ${many === 1 ? 'one octave' : `${many} octaves`} ${octaves < 0 ? 'lower' : 'higher'}, to fit the neck.`];
}

interface MelodyProps {
  melody: Melody;
  arranged: ReturnType<typeof arrangeFor>;
  instrument: Instrument;
}

function MelodyPlayer({ melody, arranged, instrument }: MelodyProps) {
  if (!arranged) {
    return <p className="column text-lg">This melody goes too low or too high for a guitar. Try it on piano.</p>;
  }
  return (
    <ScorePlayer
      song={melody}
      tune={arranged.tune}
      instrument={instrument}
      written={canEngrave(arranged.tune, melody.timeSignature)}
    />
  );
}

function MySong({ file }: { file: ImportedFile }) {
  const { instrument } = usePreferences();
  const navigate = useNavigate();
  const opened = useMemo(() => open(file), [file]);
  const melody = opened?.kind === 'melody' ? opened.melody : undefined;
  const arranged = useMemo(() => (melody ? arrangeFor(melody.tune, instrument) : null), [melody, instrument]);

  useEffect(() => {
    setPageTitle(file.title);
  }, [file]);

  const { ask, question } = useAsk({
    title: 'Remove this song?',
    no: 'Keep it',
    yes: 'Remove',
    onYes: async () => {
      // This page has nothing to show once the song is gone, so leave it first.
      await navigate('/songs');
      await removeImport(file.id).catch(() => undefined); // Then it is still in the list.
    },
    children: <p>This removes “{file.title}” from the app. Your own copy of the file is not changed.</p>,
  });

  const title = <SongTitle title={file.title}>{['Your own file', file.artist].filter(Boolean).join(' · ')}</SongTitle>;
  const remarks = [...(opened?.remarks ?? []), ...(arranged ? octavesInWords(arranged.octaves) : [])];

  return (
    <main className="animate-page-enter">
      {opened?.kind === 'chords' ? (
        <ChartPlayer key={instrument} song={opened.song} instrument={instrument} title={title} sheet={opened.lines} />
      ) : (
        <div className="mx-auto max-w-2xl pt-2 short:max-w-240">
          <div className="column pb-3">{title}</div>
          {melody ? (
            <MelodyPlayer key={instrument} melody={melody} arranged={arranged} instrument={instrument} />
          ) : (
            <p className="column text-lg">The app cannot read this file any more. Remove it, and add it again.</p>
          )}
        </div>
      )}
      <div className="mx-auto max-w-2xl space-y-4 px-safe pt-5 pb-8">
        <section className="card space-y-3 p-4">
          <h2 className="text-xl">About this file</h2>
          <p>It is saved on this device only. Nobody has checked it.</p>
          <ul className="list-disc space-y-1 pl-6">
            {remarks.map((remark) => (
              <li key={remark}>{remark}</li>
            ))}
          </ul>
          <button type="button" className="btn btn-quiet px-5 text-base" onClick={ask}>
            Remove this song
          </button>
        </section>
      </div>
      {question}
    </main>
  );
}

/** A song from the student's own file. */
export function MySongPage() {
  const { id } = useParams();
  const files = useImports();
  if (!files) return <p className="p-4">Loading…</p>;
  const file = files.find((item) => item.id === id);
  if (file) return <MySong key={id} file={file} />;
  return (
    <main className="p-4">
      <NotFoundPage />
    </main>
  );
}
