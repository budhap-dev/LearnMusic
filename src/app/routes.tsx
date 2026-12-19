import type { RouteObject } from 'react-router';
import { Layout } from './Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { PathPage } from './pages/PathPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { SongsPage } from './pages/SongsPage.tsx';
import { ToolsPage } from './pages/ToolsPage.tsx';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/path', element: <PathPage /> },
      { path: '/songs', element: <SongsPage /> },
      { path: '/tools', element: <ToolsPage /> },
      { path: '/settings', element: <SettingsPage /> },
      // For checking every diagram in one place. Not in the navigation.
      {
        path: '/lab',
        lazy: async () => ({ Component: (await import('../features/lab/LabPage.tsx')).LabPage }),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
