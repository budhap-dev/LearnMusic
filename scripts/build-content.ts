import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { guitarShape, pianoVoicing } from '../content/schema.ts';
import { checkGuitarShape, checkPianoVoicing, checkUnique } from './checks.ts';

// Checks everything in content/ and writes it to src/generated/ for the app.
// Any problem stops the build.

const root = new URL('../', import.meta.url);
const problems: string[] = [];

function load<T>(path: string, schema: z.ZodType<T>): T {
  const result = schema.safeParse(JSON.parse(readFileSync(new URL(path, root), 'utf8')));
  if (result.success) return result.data;
  throw new Error(`${path}\n${z.prettifyError(result.error)}`);
}

const guitarShapes = load('content/chords/guitar.json', z.array(guitarShape));
const pianoVoicings = load('content/chords/piano.json', z.array(pianoVoicing));

problems.push(
  ...guitarShapes.flatMap(checkGuitarShape),
  ...pianoVoicings.flatMap(checkPianoVoicing),
  ...checkUnique(guitarShapes.map((shape) => shape.chord), 'Guitar chord'),
  ...checkUnique(pianoVoicings.map((v) => `${v.chord} ${v.hand}`), 'Piano chord'),
);

if (problems.length > 0) {
  console.error(`Content problems:\n${problems.map((problem) => `- ${problem}`).join('\n')}`);
  process.exit(1);
}

mkdirSync(new URL('src/generated/', root), { recursive: true });
writeFileSync(
  new URL('src/generated/content.ts', root),
  `// Written by scripts/build-content.ts. Do not edit.
import type { GuitarShape, PianoVoicing } from '../../content/schema.ts';

export const guitarShapes: GuitarShape[] = ${JSON.stringify(guitarShapes)};
export const pianoVoicings: PianoVoicing[] = ${JSON.stringify(pianoVoicings)};
`,
);
console.log(`Content: ${guitarShapes.length} guitar chords, ${pianoVoicings.length} piano chords`);
