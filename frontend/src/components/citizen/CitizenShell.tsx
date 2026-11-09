import { ArrowLeft, Phone, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { EMERGENCY_LINE } from '../../config';
import Logo from '../Logo';
import BottomNav from './BottomNav';

interface Props {
    subtitle: string;
    back?: boolean;
    children: ReactNode;
}

/** Marco móvil de la app ciudadana: encabezado azul + contenido + navegación inferior. */
export default function CitizenShell({ subtitle, back, children }: Props) {
    const navigate = useNavigate();
    return (
        <div className="phone">
            <header className="c-header">
                {back && (
                    <button className="c-header__back" onClick={() => navigate(-1)} aria-label="Volver">
                        <ArrowLeft size={20} />
                    </button>
                )}
                <Logo size={28} />
                <div className="c-header__brand">
                    <strong>Radius Control</strong>
                    <span>{subtitle}</span>
                </div>
                <a className="c-header__sos" href={`tel:${EMERGENCY_LINE}`} aria-label="Llamar a la línea 123">
                    <Phone size={16} fill="currentColor" />
                    <span>{EMERGENCY_LINE}</span>
                </a>
                <button className="c-header__user" aria-label="Perfil">
                    <User size={18} fill="currentColor" />
                </button>
            </header>
            <main className="c-main">{children}</main>
            <BottomNav />
        </div>
    );
}
