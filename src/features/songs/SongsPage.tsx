import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Song } from '../../../content/schema.ts';
import { Icon } from '../../app/components/icons.tsx';
import { Page } from '../../app/components/Page.tsx';
import { RadioGroup } from '../../app/components/RadioGroup.tsx';
import { ChordName } from '../../diagrams/ChordName.tsx';
import { songs } from '../../generated/songs.ts';
import { useImports } from '../../storage/imports.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { AddFile } from '../import/AddFile.tsx';
import { chordsIn, grouped, matches, restToLearn, search, type Filters, type GroupId } from './library.ts';
import { useBefore } from './useNewChords.ts';
import { useReadiness } from './useSongs.ts';

const kinds = [
  { value: 'all', label: 'All' },
  { value: 'full-score', label: 'Melodies' },
  { value: 'chord-chart', label: 'Chords' },
] as const;

const everything: Filters = { text: '', stage: 0, kind: 'all' };
const field = 'field text-lg';

/** The closer the song, the lighter the band behind it. */
const bands: Record<GroupId, string> = { ready: 'pearl', close: 'bg-surface', far: '' };

interface ChordProps {
  name: string;
  learned: boolean;
  /** Learned since the page was last open, so its outline fills in. */
  isNew: boolean;
}

/** A solid block is a chord the student knows. A dashed one is still to learn. */
function Chord({ name, learned, isNew }: ChordProps) {
  const block = 'grid place-items-center rounded-lg border-2 px-1.5';
  const outline = `${block} border-dashed border-text`;
  return (
    <span className="relative grid h-8.5 min-w-10 text-[1.0625rem]">
      <span className="sr-only">
        {name}, {learned ? 'learned' : 'still to learn'}.
      </span>
      {isNew && <span aria-hidden="true" className={`absolute inset-0 ${outline}`} />}
      <span
        aria-hidden="true"
        className={learned ? `${block} border-text bg-text text-on-text ${isNew ? 'decor animate-fill-in' : ''}` : outline}
      >
        <ChordName list>{name}</ChordName>
      </span>
    </span>
  );
}

interface RowProps {
  song: Song;
  instrument: Instrument;
  missing: string[];
  /** What was missing when the page was last open. */
  before: string[];
}

function Row({ song, instrument, missing, before }: RowProps) {
  const chords = chordsIn(song, instrument, missing);
  const rest = restToLearn(song, missing);
  const capo = instrument === 'guitar' && song.kind === 'chord-chart' ? song.guitar.capo : 0;
  const line = [song.artist, capo > 0 && `Capo on fret ${capo}`, song.status === 'draft' && 'Not checked yet'];
  return (
    <Link to={`/songs/${song.id}`} className="lift flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg py-3">
      {/* The chords go below the words where there is no room beside them. */}
      <span className="min-w-0 grow basis-44 leading-snug">
        <span className="block text-xl leading-tight font-bold">{song.title}</span>
        <span className="block">{line.filter(Boolean).join(' · ')}</span>
        {rest && <span className="block">{rest}</span>}
      </span>
      {chords.length > 0 && (
        <span className="flex flex-wrap gap-1.25">
          {chords.map((chord) => (
            <Chord key={chord.name} {...chord} isNew={chord.learned && before.includes(`chord:${chord.name}`)} />
          ))}
        </span>
      )}
    </Link>
  );
}

export function SongsPage() {
  const { instrument, missing } = useReadiness();
  const before = useBefore();
  const [filters, setFilters] = useState(everything);
  const [searching, setSearching] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const panel = useId();
  const change = (next: Partial<Filters>) => setFilters({ ...filters, ...next });
  const found = search(songs, filters, instrument);
  const own = (useImports() ?? []).filter(
    (file) =>
      filters.stage === 0 && // A file has no stage.
      (filters.kind === 'all' || (filters.kind === 'chord-chart') === (file.format === 'chordpro')) &&
      matches(file, filters.text),
  );
  const count = found.length + own.length;

  return (
    <Page title="Songs" hideTitle className="space-y-4">
      <div className="flex max-w-6xl items-center justify-between">
        <h1>Songs</h1>
        <button
          type="button"
          aria-expanded={searching}
          aria-controls={panel}
          aria-label={searching ? 'Close search' : 'Search songs'}
          onClick={() => {
            // A closed search never hides songs.
            setFilters(everything);
            setSearching(!searching);
          }}
          className="-mr-1.5 grid size-11 cursor-pointer place-items-center rounded-xl"
        >
          <Icon name={searching ? 'close' : 'search'} className="size-7" />
        </button>
      </div>

      <form id={panel} role="search" hidden={!searching} onSubmit={(event) => event.preventDefault()} className="max-w-5xl space-y-4">
        {searching && (
          <>
            <label className="block max-w-xl font-semibold">
              <span className="mb-2 block">Song or artist</span>
              <input
                ref={box}
                type="search"
                autoFocus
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
            </div>
            <p role="status" className="font-semibold">
              {count} {count === 1 ? 'song' : 'songs'} for {instrument}
            </p>
            {count === 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilters(everything);
                  box.current?.focus();
                }}
                className="btn btn-primary"
              >
                Show every song
              </button>
            )}
          </>
        )}
      </form>

      <div>
        {grouped(found, instrument, missing).map((group) => (
          <section key={group.id} aria-labelledby={`songs-${group.id}`} className={`bleed pt-3.5 pb-4 ${bands[group.id]}`}>
            <h2
              id={`songs-${group.id}`}
              className="flex max-w-6xl justify-between gap-4 font-sans text-base leading-normal font-semibold font-stretch-normal"
            >
              {group.title}
              <span>
                {group.songs.length}
                <span className="sr-only"> {group.songs.length === 1 ? 'song' : 'songs'}</span>
              </span>
            </h2>
            <ul className="grid max-w-6xl gap-x-16 lg:grid-cols-2">
              {group.songs.map((song) => (
                <li key={song.id}>
                  <Row song={song} instrument={instrument} missing={missing(song)} before={before(song)} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section aria-labelledby="songs-own" className="bleed space-y-3 pt-3.5 pb-4">
          <h2 id="songs-own" className="max-w-6xl font-sans text-base leading-normal font-semibold font-stretch-normal">
            Your own songs
          </h2>
          {own.length > 0 && (
            <ul className="grid max-w-6xl gap-x-16 lg:grid-cols-2">
              {own.map((file) => (
                <li key={file.id}>
                  <Link to={`/my-songs/${file.id}`} className="lift block rounded-lg py-3 leading-snug">
                    <span className="block text-xl leading-tight font-bold wrap-anywhere">{file.title}</span>
                    <span className="block">
                      {[file.artist, file.format === 'chordpro' ? 'Chords' : 'Melody'].filter(Boolean).join(' · ')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="max-w-2xl">
            Add a ChordPro file for chords and words, or a MusicXML file for a melody. It stays on this device.
          </p>
          <AddFile />
        </section>
      </div>
    </Page>
  );
}
