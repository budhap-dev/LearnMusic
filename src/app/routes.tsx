import { Navigate, useLocation, type RouteObject } from 'react-router';
import { LearnPage } from '../features/path/LearnPage.tsx';
import { StagesPage } from '../features/path/StagesPage.tsx';
import { Layout } from './Layout.tsx';
import { ErrorPage } from './pages/ErrorPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { Root } from './Root.tsx';

/** Links from before the redesign: "/path", and "/path#stage-3" for one stage. */
function OldPath() {
  const stage = /^#stage-([1-5])$/.exec(useLocation().hash)?.[1];
  return <Navigate replace to={stage ? `/stages/${stage}` : '/'} />;
}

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
          { path: '/', element: <LearnPage /> },
          { path: '/stages', element: <StagesPage /> },
          { path: '/stages/:stage', element: <LearnPage /> },
          { path: '/path', element: <OldPath /> },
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
          // Finds out how well the app can hear real instruments, before lessons listen.
          {
            path: '/lab/listening',
            lazy: async () => ({
              Component: (await import('../features/lab/ListeningLab.tsx')).ListeningLab,
            }),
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
      {
        path: '/my-songs/:id',
        lazy: async () => ({ Component: (await import('../features/import/MySongPage.tsx')).MySongPage }),
      },
    ],
  },
];
