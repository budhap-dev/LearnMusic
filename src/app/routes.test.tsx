import 'fake-indexeddb/auto';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setPreferences } from '../storage/preferences.ts';
import { routes } from './routes.tsx';

function renderAt(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

const pageHeading = () => screen.getByRole('heading', { level: 1 });

beforeAll(() => {
  // jsdom has no scrolling, which the router restores after a page change.
  vi.stubGlobal('scrollTo', vi.fn());
});

beforeEach(() => {
  setPreferences({ theme: 'system', motion: 'system', instrument: 'guitar' });
});

describe('routes', () => {
  it.each([
    ['/', 'First sounds'],
    ['/stages', 'All stages'],
    ['/stages/3', 'First songs'],
    ['/stages/6', 'Page not found'],
    ['/path', 'First sounds'],
    ['/path#stage-3', 'First songs'],
    ['/songs', 'Songs'],
    ['/tools', 'Tools'],
    ['/settings', 'Settings'],
    ['/no-such-page', 'Page not found'],
  ])('shows the page for %s', async (path, title) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(title);
    // The title is set just after the page is drawn.
    await waitFor(() => expect(document.title).toBe(`${title} | Pick & Keys`));
  });

  it('marks the current page, and moves focus to the content after a page change', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const nav = within(screen.getByRole('navigation', { name: 'Main' }));
    expect(nav.getByRole('link', { name: 'Learn' })).toHaveAttribute('aria-current', 'page');

    await user.click(nav.getByRole('link', { name: 'Songs' }));

    await waitFor(() => expect(pageHeading()).toHaveTextContent('Songs'));
    expect(nav.getByRole('link', { name: 'Songs' })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'Learn' })).not.toHaveAttribute('aria-current');
    // The focus moves just after the page is drawn.
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  });
});

describe('instrument switch', () => {
  it('changes the instrument across the app', async () => {
    const user = userEvent.setup();
    renderAt('/');
    expect(screen.getByRole('radio', { name: 'Guitar' })).toBeChecked();
    expect(await screen.findByRole('button', { name: 'Tune up' })).toBeVisible();

    await user.click(screen.getByRole('radio', { name: 'Piano' }));

    expect(screen.getByRole('radio', { name: 'Piano' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Find C' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Tune up' })).not.toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-instrument', 'piano');
  });
});
