import { useEffect } from 'react';
import { Select } from '../../app/components/Select.tsx';
import { useTransport } from '../../audio/hooks.ts';
import { setDrums } from '../../audio/transport.ts';
import type { DrumId } from '../../music/drums.ts';

const names: [DrumId, string][] = [
  ['none', 'No drums'],
  ['soft', 'Soft beat'],
  ['simple', 'Simple beat'],
  ['busy', 'Busy beat'],
];

/** Chooses a drum beat, also while the music plays. The drums stop when the song closes. */
export function DrumSelect({ start = 'none' }: { start?: DrumId }) {
  const { drums } = useTransport();
  useEffect(() => {
    setDrums(start);
    return () => setDrums('none');
  }, [start]);

  return (
    <Select label="Drums" value={drums} onChange={(value) => setDrums(value as DrumId)}>
      {names.map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </Select>
  );
}
