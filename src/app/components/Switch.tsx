import type { ReactNode } from 'react';

interface Props {
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/** Turns one thing on or off. The round part is on the right when it is on. */
export const Switch = ({ on, onChange, disabled, className = '', children }: Props) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    disabled={disabled}
    onClick={() => onChange(!on)}
    className={`inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-left font-semibold disabled:cursor-default disabled:opacity-60 ${className}`}
  >
    <span
      aria-hidden="true"
      className={`flex h-6.5 w-11 shrink-0 items-center rounded-full border-2 border-text p-0.5 ${on ? 'bg-text' : ''}`}
    >
      <span
        className={`size-4.5 rounded-full transition-transform duration-(--duration-press) ${
          on ? 'translate-x-4.5 bg-on-text' : 'bg-text'
        }`}
      />
    </span>
    <span>{children}</span>
  </button>
);
