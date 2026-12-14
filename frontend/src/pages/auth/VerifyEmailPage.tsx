import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { resendCode, verifyEmail } from '../../api/authApi';
import { homeFor, useAuth } from '../../auth/AuthContext';
import { USE_MOCK } from '../../config';
import AuthLayout from './AuthLayout';
import { readError } from './fields';

const COOLDOWN = 60;

export default function VerifyEmailPage() {
    const { user, signIn, signOut } = useAuth();
    const navigate = useNavigate();
    const [code, setCode] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [info, setInfo] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [wait, setWait] = useState(COOLDOWN);

    useEffect(() => {
        if (wait <= 0) return;
        const t = setTimeout(() => setWait((w) => w - 1), 1000);
        return () => clearTimeout(t);
    }, [wait]);

    if (!user) return <Navigate to="/login" replace />;
    if (user.emailVerified || user.role !== 'CITIZEN') return <Navigate to={homeFor(user)} replace />;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            signIn(await verifyEmail(user.email, code));
            navigate('/reportar', { replace: true });
        } catch (err) {
            setError(readError(err).message);
        } finally {
            setBusy(false);
        }
    };

    const resend = async () => {
        setError(null);
        setInfo(null);
        try {
            await resendCode(user.email);
            setInfo('Le enviamos un código nuevo.');
            setWait(COOLDOWN);
        } catch (err) {
            setError(readError(err).message);
        }
    };

    return (
        <AuthLayout
            title="Verifique su correo"
            subtitle={
                <>
                    Escriba el código de 6 dígitos que enviamos a <b>{user.email}</b>. Vence en 15 minutos.
                </>
            }
        >
            <form className="auth__form" onSubmit={submit} noValidate>
                <input
                    className="input code-input"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="••••••"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    aria-label="Código de verificación"
                    autoFocus
                />
                {USE_MOCK && <p className="hint hint--center">Modo demo: el código es 123456.</p>}
                {error && <div className="notice notice--red notice--solid">{error}</div>}
                {info && <div className="notice notice--green">{info}</div>}
                <button className="btn btn--navy btn--block btn--lg" disabled={busy || code.length !== 6}>
                    <MailCheck size={18} /> {busy ? 'Verificando…' : 'Verificar correo'}
                </button>
                <button type="button" className="btn btn--ghost btn--block" onClick={resend} disabled={wait > 0}>
                    {wait > 0 ? `Reenviar código en ${wait} s` : 'Reenviar código'}
                </button>
            </form>
            <button className="auth__link" onClick={signOut}>
                Usar otra cuenta
            </button>
        </AuthLayout>
    );
}
