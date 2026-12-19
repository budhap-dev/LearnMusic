import { NavLink } from 'react-router';
import { Icon, type IconName } from './icons.tsx';

const items: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/path', label: 'Path', icon: 'path' },
  { to: '/songs', label: 'Songs', icon: 'songs' },
  { to: '/tools', label: 'Tools', icon: 'tools' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
];

/** A dark bar at the bottom on phones, and a plain list at the side from 768 px. */
export function MainNav() {
  return (
    <nav
      aria-label="Main"
      className="main-nav fixed inset-x-0 bottom-0 z-20 px-[max(0.5rem,env(safe-area-inset-left))] pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] short:py-1 md:static md:px-4 md:py-6"
    >
      <ul className="mx-auto flex max-w-md gap-1 md:sticky md:top-4 md:flex-col">
        {items.map((item) => (
          <li key={item.to} className="flex-1">
            <NavLink
              to={item.to}
              className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[0.8125rem] font-semibold text-text aria-[current=page]:bg-text aria-[current=page]:text-on-text short:min-h-11 short:flex-row short:gap-1.5 md:min-h-12 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-base"
            >
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
