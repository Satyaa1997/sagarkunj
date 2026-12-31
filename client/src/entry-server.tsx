import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import { App } from './App';
export { COMPANY, TAGLINE, defaultSeo, legalSeo } from './config/content';

export interface Snapshot { settings?: unknown; content?: Record<string, unknown> }
export async function render(url: string, snapshot: Snapshot = {}): Promise<string> {
  const client = new QueryClient();
  if (snapshot.settings) client.setQueryData(['settings'], snapshot.settings);
  for (const [page, data] of Object.entries(snapshot.content ?? {})) client.setQueryData(['content', page], data);
  const { prelude } = await prerenderToNodeStream(<StrictMode><QueryClientProvider client={client}><StaticRouter location={url}><App /></StaticRouter></QueryClientProvider></StrictMode>,
    // Keeps every page in one piece. By default React hides larger parts and moves them with inline scripts, which the CSP blocks.
    { progressiveChunkSize: Number.POSITIVE_INFINITY });
  let html = '';
  for await (const chunk of prelude) html += String(chunk);
  return html;
}
