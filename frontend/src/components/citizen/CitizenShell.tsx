import { ArrowLeft, LogOut, Phone, User } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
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
    const { user, signOut } = useAuth();
    const [menu, setMenu] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!menu) return;
        const close = (e: MouseEvent) => {
            if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
        };
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, [menu]);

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
                <div className="c-header__menu" ref={menuRef}>
                    <button className="c-header__user" aria-label="Perfil" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
                        <User size={18} fill="currentColor" />
                    </button>
                    {menu && user && (
                        <div className="user-menu">
                            <b>{user.fullName}</b>
                            <small>{user.email}</small>
                            {user.phone && <small>Cel. {user.phone}</small>}
                            <button
                                onClick={() => {
                                    signOut();
                                    navigate('/login', { replace: true });
                                }}
                            >
                                <LogOut size={16} /> Cerrar sesión
                            </button>
                        </div>
                    )}
                </div>
            </header>
            <main className="c-main">{children}</main>
            <BottomNav />
        </div>
    );
}
