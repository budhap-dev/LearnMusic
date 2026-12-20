import { Link, useLocation } from 'react-router';
import { Icon, type IconName } from './icons.tsx';

const items: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Learn', icon: 'learn' },
  { to: '/songs', label: 'Songs', icon: 'songs' },
  { to: '/tools', label: 'Tools', icon: 'tools' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
];

/** A dark bar at the bottom on phones, and a row of links in the header from 768 px. */
export function MainNav() {
  const { pathname } = useLocation();
  // The stages are part of Learn.
  const isCurrent = (to: string) => pathname === to || (to === '/' && pathname.startsWith('/stages'));
  return (
    <nav
      aria-label="Main"
      className="main-nav fixed inset-x-0 bottom-0 z-20 px-[max(0.5rem,env(safe-area-inset-left))] pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] short:py-1 md:static md:p-0"
    >
      <ul className="mx-auto flex max-w-md gap-1 md:max-w-none">
        {items.map((item) => (
          <li key={item.to} className="flex-1 md:flex-none">
            <Link
              to={item.to}
              aria-current={isCurrent(item.to) ? 'page' : undefined}
              className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[0.8125rem] font-semibold text-text aria-[current=page]:bg-text aria-[current=page]:text-on-text short:min-h-11 short:flex-row short:gap-1.5 md:min-h-12 md:px-3 md:text-base lg:px-4 lg:text-lg"
            >
              <Icon name={item.icon} className="size-6 md:hidden" />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
