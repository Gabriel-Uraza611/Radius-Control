import { Eye, EyeOff } from 'lucide-react';
import { useState, type InputHTMLAttributes } from 'react';
import { ApiException } from '../../api/http';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
    hint?: string;
}

export function Field({ label, error, hint, ...input }: FieldProps) {
    return (
        <label className="field">
            <span className="field__label">{label}</span>
            <input className={`input${error ? ' input--error' : ''}`} {...input} />
            {error ? <span className="field__error">{error}</span> : hint && <span className="hint">{hint}</span>}
        </label>
    );
}

export function PasswordField(props: FieldProps) {
    const [show, setShow] = useState(false);
    const { label, error, hint, ...input } = props;
    return (
        <label className="field">
            <span className="field__label">{label}</span>
            <span className="input-wrap">
                <input className={`input${error ? ' input--error' : ''}`} type={show ? 'text' : 'password'} {...input} />
                <button type="button" className="input-wrap__btn" onClick={() => setShow((v) => !v)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
            </span>
            {error ? <span className="field__error">{error}</span> : hint && <span className="hint">{hint}</span>}
        </label>
    );
}

/** Mensaje general + errores por campo de una ApiException. */
export function readError(e: unknown): { message: string; fields: Record<string, string> } {
    if (e instanceof ApiException) return { message: e.message, fields: e.fieldErrors ?? {} };
    return { message: (e as Error)?.message || 'Ocurrió un error inesperado', fields: {} };
}
