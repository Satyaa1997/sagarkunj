import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Seo } from '@/components/layout/Seo';
import { legalSeo } from '@/config/content';

/** Drafts. Remove the notice only after a lawyer has reviewed the text for the company. */
export function Legal({ path, title, children }: { path: keyof typeof legalSeo; title: string; children: ReactNode }) {
  return (
    <article className="legal ivory"><Seo {...legalSeo[path]} path={path} noindex /><div className="wrap legal-in"><h1 className="h-page">{title}</h1>
      <p className="legal-note" role="note"><strong>Draft for legal review.</strong> This text is a starting point. It must be reviewed and completed for the company by a qualified legal professional before the website is published.</p>
      {children}<p>Questions about this page can be sent through the <Link to="/contact">contact page</Link>.</p></div></article>
  );
}
