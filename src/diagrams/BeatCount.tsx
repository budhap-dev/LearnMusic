interface Props {
  beatsPerBar: number;
  /** The beat being heard, from 0. Null when stopped. */
  active: number | null;
}

/** 1 2 3 4, with the beat being heard filled in and larger. */
export function BeatCount({ beatsPerBar, active }: Props) {
  return (
    <ol aria-label="Count" className="ground mx-auto flex w-fit gap-3 p-2 short:gap-0.5 short:p-1">
      {Array.from({ length: beatsPerBar }, (_, beat) => (
        <li
          key={beat}
          data-active={beat === active || undefined}
          className={`grid size-11 place-items-center rounded-full border-3 text-xl font-bold ${
            beat === active
              ? 'scale-115 border-on-now bg-now text-on-now'
              : 'border-transparent bg-lane-block text-text'
          }`}
        >
          {beat + 1}
        </li>
      ))}
    </ol>
  );
}
