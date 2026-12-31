import '@fontsource-variable/cormorant-garamond/index.css';
import '@fontsource-variable/manrope/index.css';
import './styles/index.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { baked } from './hooks/useSite';

const client = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } });
// The same published text the page was prerendered with, so hydration matches. It is refreshed right after.
const text = document.getElementById('snapshot')?.textContent;
if (text) {
  Object.assign(baked, JSON.parse(text));
  if (baked.settings) client.setQueryData(['settings'], baked.settings, { updatedAt: 1 });
  for (const [page, data] of Object.entries(baked.content)) client.setQueryData(['content', page], data, { updatedAt: 1 });
}

const root = document.getElementById('root')!;
const app = <StrictMode><QueryClientProvider client={client}><BrowserRouter><App /></BrowserRouter></QueryClientProvider></StrictMode>;
// Prerendered pages name their route. Any other address starts from an empty root.
if (root.dataset.route === location.pathname.replace(/(.)\/$/, '$1')) hydrateRoot(root, app);
else { root.replaceChildren(); createRoot(root).render(app); }
