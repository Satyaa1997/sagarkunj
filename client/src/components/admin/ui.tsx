import { useCallback, useRef, type ReactNode } from 'react';
import type { Meta } from '@/types';
import { readError } from '@/services/api';
import { useDialog } from '../ui/useDialog';

export const PageHead = ({ title, children }: { title: string; children?: ReactNode }) => <div className="a-head"><h1>{title}</h1><div className="a-actions">{children}</div></div>;
export const Status = ({ value }: { value: string }) => <span className="a-status" data-status={value}>{value}</span>;
export const ErrorNote = ({ error }: { error: unknown }) => (error ? <p className="a-error" role="alert">{(() => { const e = readError(error); return e.fields.length ? `${e.message}: ${e.fields.map((f) => `${f.field} ${f.message}`).join('; ')}` : e.message; })()}</p> : null);
export const Empty = ({ children }: { children: ReactNode }) => <p className="a-empty">{children}</p>;

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), latest = useRef(onClose); latest.current = onClose;
  const close = useCallback(() => latest.current(), []);
  useDialog(ref, true, close);
  return (
    <div className="a-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className={`a-modal ${wide ? 'a-modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1}>
        <div className="a-modal-head"><h2>{title}</h2><button type="button" onClick={close} className="a-x" aria-label="Close">×</button></div>{children}
      </div>
    </div>
  );
}
export function Confirm({ title, text, action, danger, busy, error, onConfirm, onClose }: { title: string; text: ReactNode; action: string; danger?: boolean; busy?: boolean; error?: unknown; onConfirm: () => void; onClose: () => void }) {
  return <Modal title={title} onClose={onClose}><div className="a-text">{text}</div><ErrorNote error={error} /><div className="a-modal-foot"><button type="button" className="a-btn" data-autofocus onClick={onClose}>Cancel</button><button type="button" className={`a-btn ${danger ? 'a-danger' : 'a-primary'}`} disabled={busy} onClick={onConfirm}>{action}</button></div></Modal>;
}
export function Pager({ meta, onPage }: { meta?: Meta; onPage: (p: number) => void }) {
  if (!meta || meta.pages < 2) return null;
  return <nav className="a-pager" aria-label="Pages"><button type="button" className="a-btn" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>Previous</button><span>Page {meta.page} of {meta.pages}</span><button type="button" className="a-btn" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>Next</button></nav>;
}
export const fmtDate = (d: string, time = false) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...(time && { hour: 'numeric', minute: '2-digit' }) });
export const fmtSize = (n: number) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);
