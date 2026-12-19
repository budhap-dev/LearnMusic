import { NavLink } from 'react-router';
import { Icon, type IconName } from './icons.tsx';

const items: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/path', label: 'Path', icon: 'path' },
  { to: '/songs', label: 'Songs', icon: 'songs' },
  { to: '/tools', label: 'Tools', icon: 'tools' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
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
              className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm text-muted -outline-offset-4 short:min-h-11 short:flex-row short:gap-1.5 aria-[current=page]:font-bold aria-[current=page]:text-accent md:min-h-12 md:flex-row md:justify-start md:gap-3 md:rounded-(--r-field) md:px-2 md:text-base md:hover:bg-bg"
            >
              <span className="nav-icon">
                <span className="decor block">
                  <Icon name={item.icon} />
                </span>
              </span>
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
