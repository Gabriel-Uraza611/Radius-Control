import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Send } from 'lucide-react';
import { forgotPassword, resetPassword } from '../../api/authApi';
import AuthLayout from './AuthLayout';
import { Field, PasswordField, readError } from './fields';

/** Recuperar contraseña: 1) correo → 2) código + contraseña nueva → 3) listo. */
export default function ForgotPasswordPage() {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const run = async (fn: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await fn();
        } catch (err) {
            setError(readError(err).message);
        } finally {
            setBusy(false);
        }
    };

    const sendCode = (e: FormEvent) => {
        e.preventDefault();
        void run(async () => {
            await forgotPassword(email.trim());
            setStep(2);
        });
    };

    const reset = (e: FormEvent) => {
        e.preventDefault();
        if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(password)) {
            setError('La contraseña debe tener mínimo 8 caracteres, con letras y números');
            return;
        }
        void run(async () => {
            await resetPassword(email.trim(), code, password);
            setStep(3);
        });
    };

    return (
        <AuthLayout
            title="Recuperar contraseña"
            subtitle={
                step === 1
                    ? 'Le enviaremos un código a su correo registrado.'
                    : step === 2
                      ? `Si ${email} está registrado, recibirá un código de 6 dígitos.`
                      : 'Su contraseña fue actualizada.'
            }
        >
            {step === 1 && (
                <form className="auth__form" onSubmit={sendCode} noValidate>
                    <Field label="Correo electrónico" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    {error && <div className="notice notice--red notice--solid">{error}</div>}
                    <button className="btn btn--navy btn--block btn--lg" disabled={busy || !email.includes('@')}>
                        <Send size={18} /> {busy ? 'Enviando…' : 'Enviar código'}
                    </button>
                </form>
            )}
            {step === 2 && (
                <form className="auth__form" onSubmit={reset} noValidate>
                    <Field
                        label="Código"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete="one-time-code"
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    />
                    <PasswordField label="Contraseña nueva" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="Mínimo 8 caracteres, con letras y números." />
                    {error && <div className="notice notice--red notice--solid">{error}</div>}
                    <button className="btn btn--navy btn--block btn--lg" disabled={busy || code.length !== 6 || !password}>
                        <KeyRound size={18} /> {busy ? 'Guardando…' : 'Cambiar contraseña'}
                    </button>
                    <button type="button" className="auth__link" onClick={() => setStep(1)}>
                        Usar otro correo
                    </button>
                </form>
            )}
            {step === 3 && (
                <Link to="/login" className="btn btn--navy btn--block btn--lg">
                    Iniciar sesión
                </Link>
            )}
            {step !== 3 && (
                <Link to="/login" className="auth__link">
                    Volver al inicio de sesión
                </Link>
            )}
        </AuthLayout>
    );
}
