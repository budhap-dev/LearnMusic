import type { RouteObject } from 'react-router';
import { HomePage } from '../features/home/HomePage.tsx';
import { PathPage } from '../features/path/PathPage.tsx';
import { Layout } from './Layout.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { SongsPage } from './pages/SongsPage.tsx';
import { ToolsPage } from './pages/ToolsPage.tsx';
import { Root } from './Root.tsx';

export const routes: RouteObject[] = [
  {
    element: <Root />,
    // Shown for a moment when the first page opened is one that loads separately.
    hydrateFallbackElement: <p className="p-4">Loading…</p>,
    children: [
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
      // Lessons load separately, because they bring the audio engine with them.
      {
        path: '/learn/:id',
        lazy: async () => ({
          Component: (await import('../features/lesson/LessonPage.tsx')).LessonPage,
        }),
      },
    ],
  },
];
