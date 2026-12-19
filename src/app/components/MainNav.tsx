import { NavLink } from 'react-router';
import { HomeIcon, PathIcon, SettingsIcon, SongsIcon, ToolsIcon } from './icons.tsx';

const items = [
  { to: '/', label: 'Home', icon: <HomeIcon /> },
  { to: '/path', label: 'Path', icon: <PathIcon /> },
  { to: '/songs', label: 'Songs', icon: <SongsIcon /> },
  { to: '/tools', label: 'Tools', icon: <ToolsIcon /> },
  { to: '/settings', label: 'Settings', icon: <SettingsIcon /> },
];

/** A bottom bar on phones and a side bar from 768 px. */
export function MainNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-muted/40 bg-surface px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] md:static md:border-t-0 md:border-r md:p-4"
    >
      <ul className="mx-auto flex max-w-md md:sticky md:top-4 md:flex-col md:gap-1">
        {items.map((item) => (
          <li key={item.to} className="flex-1">
            <NavLink
              to={item.to}
              className="relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm text-muted -outline-offset-4 short:min-h-11 short:flex-row short:gap-1.5 before:absolute before:inset-x-3 before:top-0 before:h-1 before:rounded-b before:bg-accent before:opacity-0 aria-[current=page]:font-bold aria-[current=page]:text-accent aria-[current=page]:before:opacity-100 md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-lg md:px-4 md:text-base md:before:inset-x-auto md:before:inset-y-2 md:before:left-0 md:before:h-auto md:before:w-1 md:before:rounded md:aria-[current=page]:bg-bg"
            >
              {item.icon}
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
