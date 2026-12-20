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

/** Starts with the drums of a song. They stop when the song closes. */
export function useDrums(start: DrumId = 'none') {
  useEffect(() => {
    setDrums(start);
    return () => setDrums('none');
  }, [start]);
}

/** Chooses a drum beat, also while the music plays. */
export function DrumSelect({ chip }: { chip?: boolean }) {
  const { drums } = useTransport();
  return (
    <Select label="Drums" chip={chip} value={drums} onChange={(value) => setDrums(value as DrumId)}>
      {names.map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </Select>
  );
}
