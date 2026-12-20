import { FileProblem } from './problem.ts';

const damaged = () => new FileProblem('This file is damaged, so the app cannot open it.');

/** Unpacks with the browser's own code, and stops if the result grows too large. */
async function inflate(bytes: Uint8Array<ArrayBuffer>, most: number): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Response(bytes).body!.pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > most) {
      await reader.cancel();
      throw new FileProblem('This file is too large for the app.');
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.length;
  }
  return all;
}

/** The first file in a zip with a name that is wanted, or undefined. */
export async function unzipOne(
  zip: Uint8Array<ArrayBuffer>,
  wanted: (name: string) => boolean,
  most: number,
): Promise<Uint8Array<ArrayBuffer> | undefined> {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  try {
    // The list of files is at the end, after a mark that may have a comment behind it.
    let end = zip.length - 22;
    while (view.getUint32(end, true) !== 0x06054b50) end--;
    let entry = view.getUint32(end + 16, true);
    for (let left = view.getUint16(end + 10, true); left > 0; left--) {
      if (view.getUint32(entry, true) !== 0x02014b50) throw damaged();
      const method = view.getUint16(entry + 10, true);
      const size = view.getUint32(entry + 20, true);
      const nameLength = view.getUint16(entry + 28, true);
      const name = new TextDecoder().decode(zip.subarray(entry + 46, entry + 46 + nameLength));
      if (wanted(name)) {
        const local = view.getUint32(entry + 42, true);
        const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        const packed = zip.slice(start, start + size);
        if (method === 0) return packed;
        if (method === 8) return await inflate(packed, most);
        throw damaged();
      }
      entry += 46 + nameLength + view.getUint16(entry + 30, true) + view.getUint16(entry + 32, true);
    }
  } catch (error) {
    throw error instanceof FileProblem ? error : damaged();
  }
  return undefined;
}
