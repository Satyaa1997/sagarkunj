import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router-dom';

export const Arrow = () => (
  <svg viewBox="0 0 24 12" aria-hidden="true" className="arrow"><path d="M0 6h22M17 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
);

type Variant = 'gold' | 'navy' | 'line';
export const ButtonLink = ({ variant = 'gold', children, ...rest }: ComponentProps<typeof Link> & { variant?: Variant }) => (
  <Link {...rest} className={`btn btn-${variant} ${rest.className ?? ''}`}><span>{children}</span><Arrow /></Link>
);

/** Each line sits in its own mask so it can rise into view. A line break in the text starts a new line. */
export function Heading({ as: Tag = 'h2', text, className = 'h-section', id }: { as?: 'h1' | 'h2' | 'h3'; text: string; className?: string; id?: string }) {
  return (
    <Tag className={className} id={id} data-reveal="lines">
      {text.split('\n').map((line, i) => <span className="line" key={i}><span>{line}{' '}</span></span>)}
    </Tag>
  );
}

export const Eyebrow = ({ children }: { children: ReactNode }) => <p className="eyebrow">{children}</p>;

export const Paragraphs = ({ text, className = 'body' }: { text: string; className?: string }) => (
  <div className={className} data-reveal="group">{text.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
);

export const ConceptLabel = ({ children = 'Illustrative Visualization' }: { children?: ReactNode }) => <p className="concept">{children}</p>;
