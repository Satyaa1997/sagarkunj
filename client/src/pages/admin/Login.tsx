import { Logo } from '@/components/ui/Logo';
import { useState, type FormEvent } from 'react';
import { ErrorNote } from '@/components/admin/ui';
import { useAuth } from '@/context/AuthContext';

export default function Login() {
  const { signIn } = useAuth(), [error, setError] = useState<unknown>(null), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setError(null);
    try { await signIn(String(f.get('email')), String(f.get('password'))); } catch (x) { setError(x); setBusy(false); }
  };
  return (
    <main className="admin a-login"><form onSubmit={submit}><Logo sizes="230px" eager /><h1>Sign in</h1>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <ErrorNote error={error} /><button className="a-btn a-primary" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button></form></main>
  );
}
