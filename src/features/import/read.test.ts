import { expect, it } from 'vitest';
import { readFile } from './read.ts';
import { note, score } from './testScore.ts';

const bytes = (text: string) => new Uint8Array(new TextEncoder().encode(text));

async function squeezed(data: Uint8Array<ArrayBuffer>) {
  const stream = new Response(data).body!.pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Numbers of 2 or 4 bytes at places in a block of zeros. */
function block(size: number, short: Record<number, number>, long: Record<number, number>) {
  const view = new DataView(new ArrayBuffer(size));
  for (const [at, value] of Object.entries(short)) view.setUint16(Number(at), value, true);
  for (const [at, value] of Object.entries(long)) view.setUint32(Number(at), value, true);
  return new Uint8Array(view.buffer);
}

/** A zip with no checksums, which the app does not use. */
async function zip(files: [string, string][], squeeze = true): Promise<Uint8Array<ArrayBuffer>> {
  const locals: Uint8Array[] = [];
  const entries: Uint8Array[] = [];
  let at = 0;
  for (const [name, text] of files) {
    const data = squeeze ? await squeezed(bytes(text)) : bytes(text);
    locals.push(block(30, { 26: name.length }, { 0: 0x04034b50 }), bytes(name), data);
    entries.push(
      block(46, { 10: squeeze ? 8 : 0, 28: name.length }, { 0: 0x02014b50, 20: data.length, 42: at }),
      bytes(name),
    );
    at += 30 + name.length + data.length;
  }
  const end = block(22, { 10: files.length }, { 0: 0x06054b50, 16: at });
  return new Uint8Array([...locals, ...entries, end].flatMap((part) => [...part]));
}

const tune = score([note('C4', 8)]);
const container = ['META-INF/container.xml', '<container/>'] as [string, string];

it.each([true, false])('opens a packed MusicXML file, squeezed: %s', async (squeeze) => {
  const file = await readFile('x.mxl', await zip([container, ['score.xml', tune]], squeeze));
  expect(file).toMatchObject({ format: 'musicxml', title: 'Test Tune', artist: 'Nobody', text: tune });
});

it('looks inside a file and not at its name, and uses the name when there is no title', async () => {
  expect(await readFile('My song.v2.txt', bytes('[G]la'))).toMatchObject({ format: 'chordpro', title: 'My song.v2' });
  expect(await readFile('wrong.txt', bytes(`\uFEFF${tune}`))).toMatchObject({ format: 'musicxml' });
  const utf16 = new Uint8Array([0xff, 0xfe, ...[...'[G]la'].flatMap((letter) => [letter.charCodeAt(0), 0])]);
  expect(await readFile('a.cho', utf16)).toMatchObject({ format: 'chordpro', text: '[G]la' });
});

it('explains a file that it cannot open', async () => {
  await expect(readFile('a.zip', await zip([['notes.txt', 'hello']]))).rejects.toThrow('no music in this file');
  await expect(readFile('a.mxl', (await zip([['score.xml', tune]])).slice(0, 60))).rejects.toThrow('damaged');
  await expect(readFile('a.mp3', new Uint8Array([1, 0, 0, 2]))).rejects.toThrow('cannot read this kind');
  await expect(readFile('a.cho', bytes(`[G]${'a'.repeat(200_001)}`))).rejects.toThrow('too large');
});

it('stops unpacking a file that grows too large', async () => {
  await expect(readFile('a.mxl', await zip([['score.xml', ' '.repeat(10_000_001)]]))).rejects.toThrow('too large');
});
