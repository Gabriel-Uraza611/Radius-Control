import { Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import Logo from '../../components/Logo';
import { EMERGENCY_LINE } from '../../config';

/** Marco de las pantallas de acceso (login, registro, verificación, recuperación). */
export default function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
    return (
        <div className="auth">
            <div className="auth__card">
                <header className="auth__brand">
                    <Logo size={40} />
                    <div>
                        <strong>Radius Control</strong>
                        <span>TULUÁ · GESTIÓN DEL RIESGO</span>
                    </div>
                </header>
                <section className="auth__body">
                    <h1>{title}</h1>
                    {subtitle && <p className="auth__subtitle">{subtitle}</p>}
                    {children}
                </section>
                <a className="auth__sos" href={`tel:${EMERGENCY_LINE}`}>
                    <Phone size={14} fill="currentColor" /> ¿Emergencia en curso? Llame a la línea {EMERGENCY_LINE}
                </a>
            </div>
        </div>
    );
}
