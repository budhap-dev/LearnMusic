import type { ReactNode } from 'react';

// Decorative only: every icon sits next to a text label.
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const HomeIcon = () => (
  <Icon>
    <path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />
  </Icon>
);

export const PathIcon = () => (
  <Icon>
    <circle cx="6" cy="19" r="2" />
    <circle cx="18" cy="5" r="2" />
    <path d="M8 19h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16" />
  </Icon>
);

export const SongsIcon = () => (
  <Icon>
    <circle cx="6.5" cy="17.5" r="2.5" />
    <circle cx="17.5" cy="15.5" r="2.5" />
    <path d="M9 17.5V6l11-2v11.5" />
  </Icon>
);

export const ToolsIcon = () => (
  <Icon>
    <path d="M9 3h6l4 18H5zM6.5 15h11M12 15l5-9" />
  </Icon>
);

export const SettingsIcon = () => (
  <Icon>
    <path d="M4 7h8M18 7h2M4 17h2M12 17h8" />
    <circle cx="15" cy="7" r="3" />
    <circle cx="9" cy="17" r="3" />
  </Icon>
);

export const GuitarIcon = () => (
  <Icon>
    <path d="M13 8.2c-1.5-.6-3.2-.2-4 1-.6.9-1.2 1.2-2.3 1.4C3.5 11.1 2 14 3 17c.6 2 2 3.4 4 4 3 1 5.9-.5 6.4-3.7.2-1.1.5-1.7 1.4-2.3 1.2-.8 1.6-2.5 1-4" />
    <circle cx="9.5" cy="14.5" r="1.75" />
    <path d="M11 13l8.5-8.5M18 3l3 3" />
  </Icon>
);

export const PianoIcon = () => (
  <Icon>
    <rect x="3" y="5" width="18" height="14" rx="1.5" />
    <path d="M9 13v6M15 13v6" />
    <path d="M7.5 5h3v8h-3zM13.5 5h3v8h-3z" fill="currentColor" />
  </Icon>
);
