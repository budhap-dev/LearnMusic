import type { ReactNode } from 'react';

interface Props {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  /** A small button with the label inside it, for a row of choices beside the music. */
  chip?: boolean;
  children: ReactNode;
}

export const Select = ({ label, value, onChange, chip, children }: Props) =>
  chip ? (
    <label className="chip">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  ) : (
    <label className="block grow basis-36 font-semibold">
      <span className="mb-1 block">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="field w-full">
        {children}
      </select>
    </label>
  );
