import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getData, http, setCsrf } from '@/services/api';
import type { AdminUser } from '@/types';

interface Session { admin: AdminUser; csrfToken: string }
interface Auth { admin: AdminUser | null; ready: boolean; signIn: (email: string, password: string) => Promise<void>; signOut: () => Promise<void> }
const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null), [ready, setReady] = useState(false), client = useQueryClient();
  const clear = useCallback(() => { setCsrf(''); setAdmin(null); client.removeQueries({ queryKey: ['admin'] }); }, [client]);
  useEffect(() => {
    getData<Session>('/auth/me').then((s) => { setCsrf(s.csrfToken); setAdmin(s.admin); }, () => {}).finally(() => setReady(true));
    // An expired session anywhere returns the user to the sign-in page.
    const id = http.interceptors.response.use(undefined, (e) => { if (e?.response?.status === 401 && !String(e.config?.url).startsWith('/auth/')) clear(); return Promise.reject(e); });
    return () => http.interceptors.response.eject(id);
  }, [clear]);
  const value = useMemo<Auth>(() => ({
    admin, ready,
    signIn: async (email, password) => { const { data } = await http.post<{ data: Session }>('/auth/login', { email, password }); setCsrf(data.data.csrfToken); setAdmin(data.data.admin); },
    signOut: async () => { await http.post('/auth/logout'); clear(); },
  }), [admin, ready, clear]);
  return <AuthContext value={value}>{children}</AuthContext>;
}
export function useAuth() { const v = use(AuthContext); if (!v) throw new Error('useAuth needs AuthProvider'); return v; }
