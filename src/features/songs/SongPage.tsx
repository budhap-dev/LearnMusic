import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import type { Song } from '../../../content/schema.ts';
import { setPageTitle } from '../../app/name.ts';
import { NotFoundPage } from '../../app/pages/NotFoundPage.tsx';
import { tunes } from '../../generated/lessons.ts';
import { songs, teaches } from '../../generated/songs.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { Frame } from '../lesson/Frame.tsx';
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
                <span className="inline-flex min-h-11 items-center rounded-(--r-btn) border-2 border-dashed border-muted px-4 font-semibold">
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
    <details className="rounded-(--r-card) border-2 border-muted p-4">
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

  return (
    <Frame stage={part?.stage ?? 1} title="Song" closeTo="/songs" closeLabel="Close and go to songs">
      <div className="animate-page-enter space-y-4">
        <div>
          <h1 className="text-4xl">{song.title}</h1>
          <p className="text-lg text-muted">{song.artist}</p>
        </div>
        {part ? (
          song.kind === 'chord-chart' ? (
            <>
              {song.sections.length === 0 && (
                <p>
                  This loop gives each chord one bar, for practice. The song itself may change
                  chords at other times.
                </p>
              )}
              <ChartPlayer
                key={instrument}
                song={song}
                instrument={instrument}
                startRhythm={song[instrument].rhythm}
                startDrums={song.drums}
              />
            </>
          ) : (
            <ScorePlayer
              key={instrument}
              tune={tunes.find(({ id }) => id === song.score)!}
              song={song}
              instrument={instrument}
            />
          )
        ) : (
          <p className="text-lg">This song has no {instrument} part yet.</p>
        )}
        <ToLearn missing={missing(song)} instrument={instrument} />
        <NotChecked song={song} />
      </div>
    </Frame>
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
