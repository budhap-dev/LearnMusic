import { useId } from 'react';

interface Props<T extends string> {
  legend: string;
  hideLegend?: boolean;
  /** A dark track, for the switch in the header. */
  onLane?: boolean;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A row of choices. Native radio buttons give it arrow keys and screen reader support. */
export function RadioGroup<T extends string>({
  legend,
  hideLegend = false,
  onLane = false,
  options,
  value,
  onChange,
}: Props<T>) {
  const name = useId();

  return (
    <fieldset>
      <legend className={hideLegend ? 'sr-only' : 'mb-2 font-semibold'}>{legend}</legend>
      <div className={`seg ${onLane ? 'ground' : ''} flex flex-wrap gap-1 p-1`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="relative flex min-h-11 grow cursor-pointer items-center justify-center px-3.5 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-text"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="absolute inset-0 cursor-pointer appearance-none rounded-lg outline-none forced-colors:checked:border-4"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
