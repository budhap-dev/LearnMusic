import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { guitarShape, lesson, path, pianoVoicing, song, tune, type Lesson, type LessonCard } from '../content/schema.ts';
import { shapeName } from '../src/music/guitar.ts';
import {
  checkGuitarShape,
  checkLessons,
  checkPianoVoicing,
  checkSong,
  checkTune,
  checkUnique,
} from './checks.ts';

// Checks everything in content/ and writes it to src/generated/ for the app.
// Any problem stops the build.

const root = new URL('../', import.meta.url);

function load<T>(file: string, schema: z.ZodType<T>): T {
  const result = schema.safeParse(JSON.parse(readFileSync(new URL(file, root), 'utf8')));
  if (result.success) return result.data;
  throw new Error(`${file}\n${z.prettifyError(result.error)}`);
}

/** Every file in a folder. Each must be named after the id inside it. */
function loadFolder<T extends { id: string }>(folder: string, schema: z.ZodType<T>): T[] {
  return readdirSync(new URL(folder, root))
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const item = load(`${folder}/${name}`, schema);
      if (`${item.id}.json` !== name) throw new Error(`${folder}/${name} has the id "${item.id}"`);
      return item;
    });
}

const guitarShapes = load('content/chords/guitar.json', z.array(guitarShape));
const pianoVoicings = load('content/chords/piano.json', z.array(pianoVoicing));
const tunes = loadFolder('content/tunes', tune);
const lessons = loadFolder('content/lessons', lesson);
const songs = loadFolder('content/songs', song);
const paths = [load('content/paths/guitar.json', path), load('content/paths/piano.json', path)];

const problems = [
  ...guitarShapes.flatMap(checkGuitarShape),
  ...pianoVoicings.flatMap(checkPianoVoicing),
  ...checkUnique(guitarShapes.map(shapeName), 'Guitar chord'),
  ...checkUnique(pianoVoicings.map((v) => `${v.chord} ${v.hand} ${v.hand === 'left' ? 0 : v.inversion}`), 'Piano chord'),
  ...tunes.flatMap(checkTune),
  ...songs.flatMap((item) => checkSong(item, tunes)),
  ...checkLessons({ lessons, paths, tunes, songs, guitarShapes, pianoVoicings }),
];

if (problems.length > 0) {
  console.error(`Content problems:\n${problems.map((problem) => `- ${problem}`).join('\n')}`);
  process.exit(1);
}

function write(name: string, types: string[], values: Record<string, [string, unknown]>) {
  const lines = Object.entries(values).map(
    ([key, [type, value]]) => `export const ${key}: ${type} = ${JSON.stringify(value)};`,
  );
  writeFileSync(
    new URL(`src/generated/${name}.ts`, root),
    `// Written by scripts/build-content.ts. Do not edit.
import type { ${types.join(', ')} } from '../../content/schema.ts';

${lines.join('\n')}
`,
  );
}

/** What the Learn page shows of a lesson. A lesson about a single chord shows that chord. */
function card({ instrument, title, summary, teaches }: Lesson): LessonCard {
  const chords = teaches.filter((item) => item.startsWith('chord:')).map((item) => item.slice(6));
  const chord = chords.length === 1 ? chords[0] : undefined;
  const shape = instrument === 'guitar' ? guitarShapes.find((item) => shapeName(item) === chord) : undefined;
  return { title, summary, chord, shape };
}

mkdirSync(new URL('src/generated/', root), { recursive: true });
write('content', ['GuitarShape', 'PianoVoicing'], {
  guitarShapes: ['GuitarShape[]', guitarShapes],
  pianoVoicings: ['PianoVoicing[]', pianoVoicings],
});
// Loaded only with the lesson page.
write('lessons', ['Lesson', 'Tune'], {
  lessons: ['Lesson[]', lessons],
  tunes: ['Tune[]', tunes],
});
// Loaded with the songs pages.
write('songs', ['Song'], {
  songs: ['Song[]', songs],
  /** What each lesson teaches, to work out which songs are ready. */
  teaches: [
    'Record<string, string[]>',
    Object.fromEntries(lessons.map((item) => [item.id, item.teaches])),
  ],
});
// Small enough to load with the first page.
write('paths', ['LearningPath', 'LessonCard'], {
  paths: ['LearningPath[]', paths],
  lessonCards: ['Record<string, LessonCard>', Object.fromEntries(lessons.map((item) => [item.id, card(item)]))],
});

console.log(
  `Content: ${lessons.length} lessons, ${tunes.length} tunes, ${songs.length} songs, ${guitarShapes.length} guitar chords, ${pianoVoicings.length} piano chords`,
);
