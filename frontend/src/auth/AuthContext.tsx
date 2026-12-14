import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as authApi from '../api/authApi';
import { getToken, setToken } from '../api/http';
import { UNAUTHORIZED_EVENT, USE_MOCK } from '../config';
import type { AuthResponse, User } from '../types';

const USER_KEY = 'rc_user';

interface AuthState {
    user: User | null;
    /** true mientras se valida el token guardado al abrir la app */
    loading: boolean;
    /** Guarda la sesión tras login, registro o verificación */
    signIn: (res: AuthResponse) => void;
    signOut: () => void;
    refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const readUser = (): User | null => {
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? (JSON.parse(raw) as User) : null;
    } catch {
        return null;
    }
};

const writeUser = (u: User | null) => {
    try {
        if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
        else localStorage.removeItem(USER_KEY);
    } catch {
        /* noop */
    }
};

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(() => (getToken() ? readUser() : null));
    const [loading, setLoading] = useState(() => !!getToken() && !USE_MOCK);

    const signIn = useCallback((res: AuthResponse) => {
        setToken(res.token);
        writeUser(res.user);
        setUser(res.user);
    }, []);

    const signOut = useCallback(() => {
        setToken(null);
        writeUser(null);
        setUser(null);
    }, []);

    const refresh = useCallback(async () => {
        if (!getToken() || USE_MOCK) return;
        try {
            const u = await authApi.me();
            writeUser(u);
            setUser(u);
        } catch {
            signOut();
        }
    }, [signOut]);

    // Valida el token guardado al abrir la app
    useEffect(() => {
        if (!loading) return;
        refresh().finally(() => setLoading(false));
    }, [loading, refresh]);

    // Si la API responde 401 (token vencido) se cierra la sesión
    useEffect(() => {
        const onUnauthorized = () => signOut();
        window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
        return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    }, [signOut]);

    const value = useMemo(() => ({ user, loading, signIn, signOut, refresh }), [user, loading, signIn, signOut, refresh]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
    return ctx;
}

/** Ruta inicial según el rol. */
export const homeFor = (user: User | null) =>
    !user ? '/login' : user.role === 'OPERATOR' ? '/operador' : user.emailVerified ? '/reportar' : '/verificar';
