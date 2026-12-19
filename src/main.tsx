import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { keepOffline } from './app/offline.ts';
import { routes } from './app/routes.tsx';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element');

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={createBrowserRouter(routes)} />
  </StrictMode>,
);

// Waits for the first page, so that saving the app does not slow it down.
if (import.meta.env.PROD) {
  if (document.readyState === 'complete') void keepOffline();
  else window.addEventListener('load', () => void keepOffline(), { once: true });
}
