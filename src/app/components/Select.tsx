import type { ReactNode } from 'react';

interface Props {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  children: ReactNode;
}

export const Select = ({ label, value, onChange, children }: Props) => (
  <label className="block grow basis-36 font-semibold">
    <span className="mb-1 block">{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)} className="field w-full">
      {children}
    </select>
  </label>
);
