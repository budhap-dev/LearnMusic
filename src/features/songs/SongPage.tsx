import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import type { Song } from '../../../content/schema.ts';
import { Icon } from '../../app/components/icons.tsx';
import { setPageTitle } from '../../app/name.ts';
import { NotFoundPage } from '../../app/pages/NotFoundPage.tsx';
import { tunes } from '../../generated/lessons.ts';
import { songs, teaches } from '../../generated/songs.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { linkTo } from '../path/steps.ts';
import { ScorePlayer } from '../score/ScorePlayer.tsx';
import { ChartPlayer } from './ChartPlayer.tsx';
import { inWords, lessonFor } from './library.ts';
import { useReadiness } from './useSongs.ts';

/** What to learn first, with a link to each lesson that is written. */
function ToLearn({ missing, instrument }: { missing: string[]; instrument: Instrument }) {
  if (missing.length === 0) return null;
  return (
    <section className="card p-4">
      <h2 className="text-xl">Learn these first</h2>
      <p>You can still try the song now.</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {missing.map((thing) => {
          const lesson = lessonFor(thing, instrument, teaches);
          return (
            <li key={thing}>
              {lesson ? (
                <Link
                  to={linkTo(lesson)}
                  className="btn btn-primary min-h-11 px-4 text-base"
                >
                  {inWords(thing)}
                </Link>
              ) : (
                <span className="inline-flex min-h-11 items-center rounded-xl border-2 border-dashed border-muted px-4 font-semibold">
                  {inWords(thing)}, lesson coming later
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function NotChecked({ song }: { song: Song }) {
  if (song.status === 'verified') return null;
  return (
    <details id="to-check" className="card scroll-mt-4 p-4">
      <summary className="min-h-6 cursor-pointer font-bold">Not checked yet</summary>
      <p className="mt-2">Nobody has confirmed these parts of the song:</p>
      <ul className="list-disc pl-6">
        {song.toVerify.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </details>
  );
}

function SongView({ song }: { song: Song }) {
  const { instrument, missing } = useReadiness();
  const part = song[instrument];

  useEffect(() => {
    setPageTitle(song.title);
  }, [song]);

  const title = (
    <div className="flex min-w-0 items-center gap-2 short:grow">
      <Link
        to="/songs"
        aria-label="Close and go to songs"
        className="-ml-2 grid size-11 shrink-0 place-items-center rounded-xl"
      >
        <Icon name="close" className="size-7" />
      </Link>
      <div className="min-w-0">
        <h1 className="truncate text-xl leading-snug short:text-sm">{song.title}</h1>
        <p className="truncate text-sm font-semibold short:text-xs">
          {song.status !== 'verified' && (
            <>
              <a href="#to-check" className="underline underline-offset-2">
                Not checked yet
              </a>
              {' · '}
            </>
          )}
          {song.artist}
        </p>
      </div>
    </div>
  );

  return (
    <main className="animate-page-enter">
      {part && song.kind === 'chord-chart' ? (
        <ChartPlayer
          key={instrument}
          song={song}
          instrument={instrument}
          startRhythm={song[instrument].rhythm}
          startDrums={song.drums}
          title={title}
        />
      ) : (
        <div className="mx-auto max-w-2xl pt-2 short:max-w-240">
          <div className="column pb-3">{title}</div>
          {part && song.kind === 'full-score' ? (
            <ScorePlayer
              key={instrument}
              tune={tunes.find(({ id }) => id === song.score)!}
              song={song}
              instrument={instrument}
            />
          ) : (
            <p className="column text-lg">This song has no {instrument} part yet.</p>
          )}
        </div>
      )}
      <div className="mx-auto max-w-2xl space-y-4 px-safe pt-5 pb-8">
        {song.kind === 'chord-chart' && song.sections.length === 0 && (
          <p>
            This loop gives each chord one bar, for practice. The song itself may change chords at
            other times.
          </p>
        )}
        <ToLearn missing={missing(song)} instrument={instrument} />
        <NotChecked song={song} />
      </div>
    </main>
  );
}

export function SongPage() {
  const { id } = useParams();
  const song = songs.find((item) => item.id === id);
  if (song) return <SongView key={id} song={song} />;
  return (
    <main className="p-4">
      <NotFoundPage />
    </main>
  );
}
