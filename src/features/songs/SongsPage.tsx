import { useState } from 'react';
import { Link } from 'react-router';
import type { Song } from '../../../content/schema.ts';
import { Icon } from '../../app/components/icons.tsx';
import { Page } from '../../app/components/Page.tsx';
import { RadioGroup } from '../../app/components/RadioGroup.tsx';
import { songs } from '../../generated/songs.ts';
import { search, type Filters } from './library.ts';
import { useReadiness } from './useSongs.ts';

const kinds = [
  { value: 'all', label: 'All' },
  { value: 'full-score', label: 'Melodies' },
  { value: 'chord-chart', label: 'Chords' },
] as const;

const everything: Filters = { text: '', stage: 0, kind: 'all', readyOnly: false };
const field = 'field text-lg';

function Card({ song, stage, missing }: { song: Song; stage: number; missing: number }) {
  const ready = missing === 0;
  return (
    <Link
      to={`/songs/${song.id}`}
      className={`stage-${stage} card lift flex min-h-24 overflow-hidden`}
    >
      <span className="grid w-16 shrink-0 place-content-center bg-accent text-center text-on-accent">
        <span className="text-sm font-semibold">Stage</span>
        <span className="font-heading text-4xl leading-none font-bold">{stage}</span>
      </span>
      <span className="flex min-w-0 grow flex-col justify-center px-4 py-3">
        <span className="text-xl leading-tight font-bold">{song.title}</span>
        <span className="text-muted">{song.artist}</span>
        <span className="mt-1 flex flex-wrap gap-x-3 font-semibold">
          <span className={ready ? 'text-ok' : ''}>
            {ready ? '✓ Ready to play' : `${missing} ${missing === 1 ? 'thing' : 'things'} to learn first`}
          </span>
          {song.status === 'draft' && <span className="text-muted">Not checked yet</span>}
        </span>
      </span>
      <Icon
        name={song.kind === 'full-score' ? 'songs' : 'chords'}
        className="mr-4 size-8 self-center text-accent"
      />
    </Link>
  );
}

export function SongsPage() {
  const { instrument, missing } = useReadiness();
  const [filters, setFilters] = useState(everything);
  const change = (next: Partial<Filters>) => setFilters({ ...filters, ...next });
  const found = search(songs, filters, instrument, (song) => missing(song).length === 0);

  return (
    <Page title="Songs" className="max-w-5xl space-y-5">
      <form role="search" onSubmit={(event) => event.preventDefault()} className="space-y-4">
        <label className="block max-w-xl font-semibold">
          <span className="mb-2 block">Song or artist</span>
          <input
            type="search"
            value={filters.text}
            onChange={(event) => change({ text: event.target.value })}
            className={`${field} w-full`}
          />
        </label>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <RadioGroup legend="Type" options={kinds} value={filters.kind} onChange={(kind) => change({ kind })} />
          <label className="font-semibold">
            <span className="mb-2 block">Stage</span>
            <select
              value={filters.stage}
              onChange={(event) => change({ stage: Number(event.target.value) })}
              className={field}
            >
              <option value={0}>Any</option>
              {[1, 2, 3, 4, 5].map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
          </label>
          <label className="flex min-h-12 cursor-pointer items-center gap-3 font-semibold">
            <input
              type="checkbox"
              checked={filters.readyOnly}
              onChange={(event) => change({ readyOnly: event.target.checked })}
              className="size-6 accent-(--accent)"
            />
            Only songs I am ready for
          </label>
        </div>
      </form>

      <p role="status" className="font-semibold">
        {found.length} {found.length === 1 ? 'song' : 'songs'} for {instrument}
      </p>
      {found.length > 0 ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {found.map((song, i) => (
            <li key={song.id} className="decor animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
              <Card song={song} stage={song[instrument]!.stage} missing={missing(song).length} />
            </li>
          ))}
        </ul>
      ) : (
        <button
          type="button"
          onClick={() => setFilters(everything)}
          className="btn btn-primary"
        >
          Show every song
        </button>
      )}
    </Page>
  );
}
