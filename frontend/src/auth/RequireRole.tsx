import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from '../types';
import { homeFor, useAuth } from './AuthContext';

/** Protege una ruta: exige sesión, el rol indicado y (para ciudadanos) el correo verificado. */
export default function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return <div className="state">Cargando sesión…</div>;
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
    if (role === 'CITIZEN' && !user.emailVerified) return <Navigate to="/verificar" replace />;
    return <>{children}</>;
}
