import type {
  ChordChart,
  GuitarShape,
  LearningPath,
  Lesson,
  PianoVoicing,
  Song,
  Tune,
} from '../content/schema.ts';
import {
  chordsWithKeyboardTranspose,
  invert,
  parseChord,
  shapesWithCapo,
  transposeKey,
} from '../src/music/chords.ts';
import { forPiano } from '../src/features/player/melody.ts';
import { writtenLength } from '../src/features/score/tex.ts';
import { noteAt, shapeName, shapeNotes } from '../src/music/guitar.ts';
import { chroma, midi } from '../src/music/notes.ts';
import { isPicking } from '../src/music/picking.ts';

// Checks that a schema cannot make: does the data agree with music theory?
// Each returns a list of problems in plain words.

const sameNotes = (a: string[], b: string[]) => {
  const set = (notes: string[]) => [...new Set(notes.map(chroma))].sort((x, y) => x - y).join();
  return set(a) === set(b);
};

export function checkGuitarShape({ chord, frets, fingers, barre }: GuitarShape): string[] {
  const problems: string[] = [];
  const { notes, bass } = parseChord(chord);
  const sounding = shapeNotes(frets);

  // A slash chord may add its bass note. A seventh chord may leave out its fifth, as the usual C7 does.
  const needed = notes.includes(bass) ? notes : [...notes, bass];
  const withoutFifth = notes.length === 4 && needed.filter((note) => note !== notes[2]);
  if (!sameNotes(sounding, needed) && !(withoutFifth && sameNotes(sounding, withoutFifth))) {
    problems.push(`${chord}: sounds ${sounding.join(' ')}, but needs ${needed.join(' ')}`);
  }
  if (!sounding[0] || chroma(sounding[0]) !== chroma(bass)) {
    problems.push(`${chord}: the lowest string must sound ${bass}`);
  }

  const placed = new Set<number>();
  frets.forEach((fret, index) => {
    const string = 6 - index;
    const finger = fingers[index] ?? 0;
    const pressed = fret !== 'x' && fret > 0;
    if (pressed !== finger > 0) {
      problems.push(`${chord}: string ${string} needs a finger only where a fret is pressed`);
    }
    const underBarre = barre && fret === barre.fret && string <= barre.from && string >= barre.to;
    if (finger > 0 && placed.has(finger) && !underBarre) {
      problems.push(`${chord}: finger ${finger} is in two places`);
    }
    if (finger > 0) placed.add(finger);
  });
  return problems;
}

export function checkPianoVoicing(voicing: PianoVoicing): string[] {
  const { chord, hand, notes, fingers, inversion } = voicing;
  const problems: string[] = [];
  // In the left hand a single note is the bass note of the chord.
  const isBass = hand === 'left' && notes.length === 1;
  const expected = isBass ? [parseChord(chord).bass] : invert(chord, inversion);
  if (notes.map(chroma).join() !== expected.map(chroma).join()) {
    problems.push(`${chord}: notes must be ${expected.join(' ')} for inversion ${inversion}`);
  }
  const rising = (numbers: number[]) => numbers.every((n, i) => i === 0 || n > numbers[i - 1]!);
  if (!rising(notes.map(midi))) problems.push(`${chord}: notes must go from low to high`);
  if (fingers.length !== notes.length) problems.push(`${chord}: every note needs a finger`);
  if (!rising(hand === 'right' ? fingers : [...fingers].reverse())) {
    problems.push(`${chord}: fingers cross over`);
  }
  return problems;
}

export function checkUnique(names: string[], what: string): string[] {
  const repeated = names.filter((name, index) => names.indexOf(name) !== index);
  return repeated.map((name) => `${what} "${name}" appears twice`);
}

/** Checks that notes fill whole bars and never cross a bar line. */
function checkBars(notes: { length: number }[], beatsPerBar: number, what: string): string[] {
  const problems: string[] = [];
  let beat = 0;
  notes.forEach(({ length }, index) => {
    const bar = Math.floor(beat / beatsPerBar);
    beat += length;
    if (beat > (bar + 1) * beatsPerBar) problems.push(`${what} ${index + 1} crosses a bar line`);
  });
  if (beat % beatsPerBar !== 0) problems.push(`${what}: the last bar is not full`);
  return problems;
}

const beatsOf = (notes: { length: number }[]) => notes.reduce((sum, { length }) => sum + length, 0);

export function checkTune({ id, notes, beatsPerBar, left }: Tune): string[] {
  const problems: string[] = [];
  notes.forEach(({ note, guitar }, index) => {
    if (guitar && note && midi(noteAt(guitar.string, guitar.fret)) !== midi(note)) {
      problems.push(
        `${id}: note ${index + 1} is ${note}, but string ${guitar.string} fret ${guitar.fret} sounds ${noteAt(guitar.string, guitar.fret)}`,
      );
    }
  });
  problems.push(...checkBars(notes, beatsPerBar, `${id}: note`));
  if (left) {
    problems.push(...checkBars(left, beatsPerBar, `${id}: left-hand note`));
    if (beatsOf(left) !== beatsOf(notes)) problems.push(`${id}: the left hand is not as long as the right`);
    left.forEach(({ note, finger }, index) => {
      if (note && !finger) problems.push(`${id}: left-hand note ${index + 1} needs a finger`);
      // The bass staff, from two octaves below middle C to the C above it.
      if (note && (midi(note) < midi('C2') || midi(note) > midi('C4'))) {
        problems.push(`${id}: left-hand note ${index + 1} is too far from middle C`);
      }
    });
  }
  return problems;
}

interface Library {
  lessons: Lesson[];
  paths: LearningPath[];
  tunes: Tune[];
  songs: Song[];
  guitarShapes: GuitarShape[];
  pianoVoicings: PianoVoicing[];
}

/** Checks that lessons, paths, tunes and chords refer to things that exist. */
export function checkLessons({
  lessons,
  paths,
  tunes,
  songs,
  guitarShapes,
  pianoVoicings,
}: Library): string[] {
  const problems: string[] = [];
  const listed = paths.flatMap((path) => path.stages.flatMap((stage) => stage.lessons));
  problems.push(...checkUnique(listed, 'Path lesson'));

  for (const path of paths) {
    path.stages.forEach(({ stage, lessons: ids }, index) => {
      if (stage !== index + 1) problems.push(`${path.instrument}: stages must run from 1 to 5`);
      for (const id of ids) {
        if (!lessons.some((lesson) => lesson.id === id)) problems.push(`${id} is in a path but has no file`);
        if (!id.startsWith(`${path.instrument}-${stage}-`)) problems.push(`${id} is in the wrong stage`);
      }
    });
  }

  for (const { id, instrument, stage, steps } of lessons) {
    if (!listed.includes(id)) problems.push(`${id} is not in a path`);
    if (!id.startsWith(`${instrument}-${stage}-`)) problems.push(`${id} does not match its stage`);

    // A left hand has one voicing of each chord. A right hand needs the inversion asked for.
    const hasChord = (chord: string, hand: 'left' | 'right', inversion = 0) =>
      instrument === 'guitar'
        ? guitarShapes.some((shape) => shapeName(shape) === chord)
        : pianoVoicings.some(
            (voicing) =>
              voicing.chord === chord && voicing.hand === hand && (hand === 'left' || voicing.inversion === inversion),
          );

    steps.forEach(({ show }, index) => {
      const where = `${id}, step ${index + 1}`;
      if (show.type === 'chord' && !hasChord(show.chord, show.hand, show.inversion)) {
        problems.push(`${where}: no shape for ${show.chord}`);
      }
      if (show.type === 'play-chords') {
        const hands = show.hand === 'both' ? (['left', 'right'] as const) : [show.hand];
        show.chords.forEach((chord, bar) => {
          const inversion = show.inversions?.[bar];
          if (!hands.every((hand) => hasChord(chord, hand, inversion))) {
            problems.push(`${where}: no shape for ${chord}${inversion ? `, inversion ${inversion}` : ''}`);
          }
        });
        if (show.hand !== 'right' && instrument === 'guitar') problems.push(`${where}: only a piano has two hands`);
        if (show.inversions && (instrument === 'guitar' || show.inversions.length !== show.chords.length)) {
          problems.push(`${where}: give one inversion for each chord, on piano`);
        }
      }
      if (show.type === 'staff' || (show.type === 'find-keys' && show.ask === 'staff')) {
        // The staff draws natural notes only, from C4 to A5 on the treble staff and E2 to C4 on the bass staff.
        const [low, high] = show.clef === 'bass' ? ['E2', 'C4'] : ['C4', 'A5'];
        for (const note of show.notes) {
          if (/[#b]/.test(note) || midi(note) < midi(low) || midi(note) > midi(high)) {
            problems.push(`${where}: ${note} cannot be drawn on the ${show.clef} staff`);
          }
        }
      }
      if ((show.type === 'play-chords' || show.type === 'play-song') && instrument === 'piano' && isPicking(show.rhythm)) {
        problems.push(`${where}: picking patterns are for guitar`);
      }
      if ((show.type === 'play-chords' || show.type === 'play-song') && instrument === 'guitar' && show.rhythm === 'broken') {
        problems.push(`${where}: broken chords are for piano`);
      }
      if (show.type === 'play-chords' && show.quietBars.some((bar) => bar > show.chords.length)) {
        problems.push(`${where}: a quiet bar is past the end`);
      }
      if (show.type === 'song-map' || show.type === 'play-song') {
        const song = songs.find((item) => item.id === show.song);
        if (song?.kind !== 'chord-chart' || song.sections.length === 0) {
          problems.push(`${where}: no chord chart with sections called "${show.song}"`);
        } else if (song.rights.basis !== 'original') {
          problems.push(`${where}: a lesson may use only our own songs`);
        }
      }
      if (show.type === 'find-keys') {
        for (const note of show.notes) {
          if (midi(note) < midi(show.from) || midi(note) > midi(show.to)) {
            problems.push(`${where}: ${note} is not on this keyboard`);
          }
        }
      }
      if (show.type === 'play-tune') {
        const tune = tunes.find((item) => item.id === show.tune);
        if (!tune) {
          problems.push(`${where}: no tune "${show.tune}"`);
          return;
        }
        const bars = tune.notes.reduce((sum, note) => sum + note.length, 0) / tune.beatsPerBar;
        if (show.bars && (show.bars[0] > show.bars[1] || show.bars[1] > bars)) {
          problems.push(`${where}: ${tune.title} has only ${bars} bars`);
        }
        const playable = tune.notes.every((note) =>
          note.note === null || (instrument === 'guitar' ? note.guitar : note.pianoFinger),
        );
        if (!playable) problems.push(`${where}: ${tune.title} has no ${instrument} fingering`);
        if (show.hands !== 'right' && (instrument === 'guitar' || !tune.left)) {
          problems.push(`${where}: ${tune.title} has no left hand`);
        }
      }
    });
  }
  return problems;
}

/** Checks one song against music theory and against the rules in docs/SONG_CONTENT.md. */
/** What a student must have learned before a song starts with a rhythm. */
const rhythmNeeds: Partial<Record<NonNullable<ChordChart['guitar']['rhythm']>, string>> = {
  beats: 'technique:down-strums',
  eighths: 'technique:up-strums',
  'down-up': 'technique:up-strums',
  folk: 'technique:up-strums',
  offbeat: 'technique:up-strums',
  muted: 'technique:muting',
  accents: 'technique:dynamics',
  pick: 'technique:fingerpicking',
  'pick-flow': 'technique:picking-pattern',
  'pick-pinch': 'technique:pinch',
};

/** The same for a piano. */
const pianoRhythmNeeds: Partial<Record<NonNullable<ChordChart['piano']['rhythm']>, string>> = {
  broken: 'technique:broken-chords',
  accents: 'technique:dynamics',
};

export function checkSong(song: Song, tunes: Tune[]): string[] {
  const problems: string[] = [];
  const say = (problem: string) => problems.push(`${song.id}: ${problem}`);

  if (song.status === 'verified') {
    if (!song.verifiedBy || !song.verifiedOn) say('a verified song needs verifiedBy and verifiedOn');
    if (song.toVerify.length > 0) say('a verified song cannot have anything left to verify');
    if (song.bpm === null) say('a verified song needs a bpm');
    if (song.kind === 'chord-chart' && song.sections.length === 0) say('a verified song needs sections');
  } else if (song.toVerify.length === 0) {
    say('a draft must list what is left to verify');
  }

  if (song.kind === 'full-score') {
    const tune = tunes.find(({ id }) => id === song.score);
    if (!tune) {
      say(`no tune "${song.score}"`);
      return problems;
    }
    if (!song.guitar && !song.piano) say('needs at least one instrument');
    const notes = tune.notes.filter(({ note }) => note !== null);
    for (const length of new Set([...tune.notes, ...(tune.left ?? [])].map((note) => note.length))) {
      if (!writtenLength(length, song.timeSignature)) say(`a length of ${length} beats cannot be written as one note`);
    }
    if (song.guitar && !notes.every((note) => note.guitar)) say('the tune has no guitar fingering');
    if (song.piano && !notes.every((note) => note.pianoFinger)) say('the tune has no piano fingering');
    // The right hand plays from middle C up, on the treble staff.
    if (song.piano && forPiano(tune).notes.some(({ note }) => note !== null && midi(note) < midi('C4'))) {
      say('the melody is below middle C on piano. Set pianoOctave');
    }
    if (Number(song.timeSignature[0]) !== tune.beatsPerBar) say('the time signature does not match the tune');
    return problems;
  }

  const { key, guitar, piano, progressions, sections } = song;
  const sounding = [...new Set(Object.values(progressions).flat())];

  const need = guitar.rhythm && rhythmNeeds[guitar.rhythm];
  if (need && !guitar.requires.includes(need)) say(`the rhythm "${guitar.rhythm}" needs ${need}`);
  if (guitar.rhythm === 'broken') say('broken chords are for piano');
  if (piano.rhythm && !['hold', 'beats', 'eighths', 'long-short', 'accents', 'broken'].includes(piano.rhythm)) {
    say(`the rhythm "${piano.rhythm}" is for guitar`);
  }
  const pianoNeed = piano.rhythm && pianoRhythmNeeds[piano.rhythm];
  if (pianoNeed && !piano.requires.includes(pianoNeed)) say(`the rhythm "${piano.rhythm}" needs ${pianoNeed} on piano`);
  // We cannot know the real rhythm of a recording, so a song by someone else does not suggest one.
  if (song.rights.basis !== 'original' && (guitar.rhythm || piano.rhythm || song.drums)) {
    say('only a song of our own can have a rhythm or drums to start with');
  }

  for (const { label, progression } of sections) {
    if (!progressions[progression]) say(`${label} uses a progression that does not exist: "${progression}"`);
  }
  if (transposeKey(key, -guitar.capo) !== guitar.shapesKey) {
    say(`with capo ${guitar.capo} the shapes are in ${transposeKey(key, -guitar.capo)}`);
  }
  if (transposeKey(key, -piano.keyboardTranspose) !== piano.easyKey) {
    say(`with transpose ${piano.keyboardTranspose} the piano plays in ${transposeKey(key, -piano.keyboardTranspose)}`);
  }

  for (const shape of shapesWithCapo(sounding, key, guitar.capo)) {
    const options = [shape, guitar.easier[shape]].map((chord) => `chord:${chord}`);
    if (!options.some((option) => guitar.requires.includes(option))) say(`guitar does not require ${shape}`);
  }
  if (guitar.capo > 0 !== guitar.requires.includes('technique:capo')) {
    say('guitar must require technique:capo only when it uses one');
  }
  for (const chord of chordsWithKeyboardTranspose(sounding, key, piano.keyboardTranspose)) {
    if (!piano.requires.includes(`chord:${chord}`)) say(`piano does not require ${chord}`);
  }
  return problems;
}
