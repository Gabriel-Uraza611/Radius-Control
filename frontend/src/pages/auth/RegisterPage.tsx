import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { register } from '../../api/authApi';
import { homeFor, useAuth } from '../../auth/AuthContext';
import type { RegisterRequest } from '../../types';
import AuthLayout from './AuthLayout';
import { Field, PasswordField, readError } from './fields';

const empty: RegisterRequest & { confirm: string } = {
    fullName: '',
    documentNumber: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
    acceptsDataPolicy: false
};

/** Validación en el cliente (el backend vuelve a validar todo). */
function validate(f: typeof empty): Record<string, string> {
    const e: Record<string, string> = {};
    if (f.fullName.trim().length < 3) e.fullName = 'Escriba su nombre completo';
    if (!/^[0-9]{6,10}$/.test(f.documentNumber)) e.documentNumber = 'La cédula debe tener entre 6 y 10 dígitos';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'El correo no es válido';
    if (!/^3[0-9]{9}$/.test(f.phone)) e.phone = 'El celular debe tener 10 dígitos y empezar por 3';
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(f.password)) e.password = 'Mínimo 8 caracteres, con letras y números';
    if (f.confirm !== f.password) e.confirm = 'Las contraseñas no coinciden';
    if (!f.acceptsDataPolicy) e.acceptsDataPolicy = 'Debe aceptar la política de tratamiento de datos';
    return e;
}

export default function RegisterPage() {
    const { user, signIn } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState(empty);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    if (user) return <Navigate to={homeFor(user)} replace />;

    const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        setForm((f) => ({ ...f, [k]: value }));
        setErrors((er) => ({ ...er, [k]: '' }));
    };

    const setDigits = (k: 'documentNumber' | 'phone') => (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm((f) => ({ ...f, [k]: e.target.value.replace(/\D/g, '') }));
        setErrors((er) => ({ ...er, [k]: '' }));
    };

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const v = validate(form);
        setErrors(v);
        if (Object.values(v).some(Boolean)) return;
        setBusy(true);
        setError(null);
        try {
            const { confirm: _c, ...req } = form;
            const res = await register({ ...req, email: req.email.trim(), fullName: req.fullName.trim() });
            signIn(res);
            navigate('/verificar', { replace: true });
        } catch (err) {
            const { message, fields } = readError(err);
            setError(message);
            setErrors(fields);
        } finally {
            setBusy(false);
        }
    };

    return (
        <AuthLayout title="Crear cuenta" subtitle="Sus datos permiten a la central devolverle la llamada y validar los reportes.">
            <form className="auth__form" onSubmit={submit} noValidate>
                <Field label="Nombre completo" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
                <Field
                    label="Cédula de ciudadanía"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.documentNumber}
                    onChange={setDigits('documentNumber')}
                    error={errors.documentNumber}
                />
                <Field label="Correo electrónico" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} hint="Le enviaremos un código para verificarlo." />
                <Field
                    label="Celular"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="tel-national"
                    placeholder="3001234567"
                    value={form.phone}
                    onChange={setDigits('phone')}
                    error={errors.phone}
                />
                <PasswordField label="Contraseña" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="Mínimo 8 caracteres, con letras y números." />
                <PasswordField label="Confirmar contraseña" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />

                <label className={`check${errors.acceptsDataPolicy ? ' check--error' : ''}`}>
                    <input type="checkbox" checked={form.acceptsDataPolicy} onChange={set('acceptsDataPolicy')} />
                    <span>
                        Autorizo el tratamiento de mis datos personales para la atención de emergencias, según la Ley 1581 de 2012.
                    </span>
                </label>
                {errors.acceptsDataPolicy && <span className="field__error">{errors.acceptsDataPolicy}</span>}

                {error && <div className="notice notice--red notice--solid">{error}</div>}
                <button className="btn btn--navy btn--block btn--lg" disabled={busy}>
                    <UserPlus size={18} /> {busy ? 'Creando cuenta…' : 'Crear cuenta'}
                </button>
            </form>
            <div className="auth__divider">¿Ya tiene cuenta?</div>
            <Link to="/login" className="btn btn--soft btn--block btn--lg">
                Iniciar sesión
            </Link>
        </AuthLayout>
    );
}
