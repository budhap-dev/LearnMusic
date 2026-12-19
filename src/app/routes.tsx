import type { RouteObject } from 'react-router';
import { HomePage } from '../features/home/HomePage.tsx';
import { PathPage } from '../features/path/PathPage.tsx';
import { Layout } from './Layout.tsx';
import { ErrorPage } from './pages/ErrorPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { Root } from './Root.tsx';

export const routes: RouteObject[] = [
  {
    element: <Root />,
    errorElement: <ErrorPage />,
    // Shown for a moment when the first page opened is one that loads separately.
    hydrateFallbackElement: <p className="p-4">Loading…</p>,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/', element: <HomePage /> },
          { path: '/path', element: <PathPage /> },
          {
            path: '/songs',
            lazy: async () => ({
              Component: (await import('../features/songs/SongsPage.tsx')).SongsPage,
            }),
          },
          {
            path: '/tools',
            lazy: async () => ({
              Component: (await import('../features/tools/ToolsPage.tsx')).ToolsPage,
            }),
          },
          { path: '/settings', element: <SettingsPage /> },
          // For checking every diagram in one place. Not in the navigation.
          {
            path: '/lab',
            lazy: async () => ({ Component: (await import('../features/lab/LabPage.tsx')).LabPage }),
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      // Lessons and songs load separately, because they bring the audio engine with them.
      {
        path: '/learn/:id',
        lazy: async () => ({
          Component: (await import('../features/lesson/LessonPage.tsx')).LessonPage,
        }),
      },
      {
        path: '/songs/:id',
        lazy: async () => ({ Component: (await import('../features/songs/SongPage.tsx')).SongPage }),
      },
    ],
  },
];
