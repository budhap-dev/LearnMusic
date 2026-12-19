import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { routes } from './routes.tsx';

function renderAt(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

describe('routes', () => {
  it('shows the home page at /', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'LearnMusic' })).toBeInTheDocument();
  });

  it('shows the not-found page at an unknown address', () => {
    renderAt('/no-such-page');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });

  it('goes back to the home page from the not-found page by keyboard', async () => {
    const user = userEvent.setup();
    renderAt('/no-such-page');

    await user.tab();
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('heading', { name: 'LearnMusic' })).toBeInTheDocument();
  });
});
