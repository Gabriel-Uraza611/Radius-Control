import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { login } from '../../api/authApi';
import { homeFor, useAuth } from '../../auth/AuthContext';
import AuthLayout from './AuthLayout';
import { Field, PasswordField, readError } from './fields';

export default function LoginPage() {
    const { user, signIn } = useAuth();
    const navigate = useNavigate();
    const from = (useLocation().state as { from?: string } | null)?.from;
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    if (user) return <Navigate to={homeFor(user)} replace />;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const res = await login(identifier.trim(), password);
            signIn(res);
            const home = homeFor(res.user);
            const allowed = from && ((res.user.role === 'OPERATOR') === from.startsWith('/operador'));
            navigate(allowed && res.user.emailVerified ? from! : home, { replace: true });
        } catch (err) {
            setError(readError(err).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <AuthLayout title="Iniciar sesión" subtitle="Ciudadanos y operadores de la sala de monitoreo C4.">
            <form className="auth__form" onSubmit={submit} noValidate>
                <Field
                    label="Correo o cédula"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="correo@ejemplo.com o 1116234567"
                    required
                />
                <PasswordField
                    label="Contraseña"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                {error && <div className="notice notice--red notice--solid">{error}</div>}
                <button className="btn btn--navy btn--block btn--lg" disabled={busy || !identifier.trim() || !password}>
                    <LogIn size={18} /> {busy ? 'Ingresando…' : 'Ingresar'}
                </button>
                <Link to="/recuperar" className="auth__link">
                    ¿Olvidó su contraseña?
                </Link>
            </form>
            <div className="auth__divider">¿Aún no tiene cuenta?</div>
            <Link to="/registro" className="btn btn--soft btn--block btn--lg">
                Crear cuenta de ciudadano
            </Link>
        </AuthLayout>
    );
}
