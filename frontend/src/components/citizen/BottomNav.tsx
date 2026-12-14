import { History, LayoutGrid, Map, Siren } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';

const ITEMS = [
    { to: '/inicio', label: 'Inicio', icon: LayoutGrid },
    { to: '/reportar', label: 'Reportar', icon: Siren },
    { to: '/mapa', label: 'Mapa', icon: Map },
    { to: '/historial', label: 'Historial', icon: History }
];

export default function BottomNav() {
    const { pathname } = useLocation();
    return (
        <nav className="c-nav">
            {ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                        `c-nav__item${isActive || (to === '/reportar' && pathname.startsWith('/alerta')) ? ' is-active' : ''}`
                    }
                >
                    <Icon size={20} />
                    <span>{label}</span>
                </NavLink>
            ))}
        </nav>
    );
}
