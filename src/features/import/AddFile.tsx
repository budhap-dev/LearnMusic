import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Icon } from '../../app/components/icons.tsx';
import { addImport } from '../../storage/imports.ts';

/** Opens a file from the device, keeps it here, and goes to the new song. Nothing is uploaded. */
export function AddFile() {
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const open = async (file: File) => {
    setProblem('');
    setBusy(true);
    try {
      const [{ readFile }, { FileProblem }] = await Promise.all([import('./read.ts'), import('./problem.ts')]);
      try {
        // Checked before it is read, so that a huge file cannot fill the memory.
        if (file.size > 10_000_000) throw new FileProblem('This file is too large for the app.');
        const read = await readFile(file.name, new Uint8Array(await file.arrayBuffer()));
        const id = await addImport(read).catch(() => {
          throw new FileProblem('This browser does not let the app keep files, so the song could not be added.');
        });
        await navigate(`/my-songs/${id}`);
      } catch (error) {
        setProblem(error instanceof FileProblem ? error.message : 'The app could not open this file. It may be damaged.');
      }
    } catch {
      setProblem('This part of the app could not be loaded. Check your connection and try again.');
    }
    setBusy(false);
  };

  return (
    <div className="space-y-2">
      <button type="button" className="btn btn-quiet px-5 text-base" disabled={busy} onClick={() => input.current?.click()}>
        <Icon name="open" />
        {busy ? 'Opening…' : 'Add a song file'}
      </button>
      {/* No `accept`: a phone would grey out these files, because it does not know their types. */}
      <input
        ref={input}
        type="file"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void open(file);
          event.target.value = '';
        }}
      />
      <p role="alert" className="font-semibold">
        {problem}
      </p>
    </div>
  );
}
