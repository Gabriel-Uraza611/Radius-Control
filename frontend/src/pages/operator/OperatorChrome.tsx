import { Bell, BookOpen, Diamond, LogOut, Phone, Radio, TriangleAlert, User, Waypoints } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import Logo from '../../components/Logo';
import { pad2 } from '../../utils/format';

/** Pestañas con ruta; las que no la tienen todavía se muestran como «Próximamente». */
const TABS: { label: string; to?: string }[] = [
    { label: 'Panel de Despacho', to: '/operador' },
    { label: 'Mapa de Cuadrantes', to: '/operador/cuadrantes' },
    { label: 'Registro de Alertas' },
    { label: 'Reportes Ciudadanos' }
];

export function OperatorHeader({ activeAlerts }: { activeAlerts?: number }) {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    return (
        <header className="op-header">
            <div className="op-header__brand">
                <Logo size={32} />
                <div>
                    <strong>Radius Control</strong>
                    <span>ALCALDÍA DE TULUÁ · GESTIÓN DEL RIESGO</span>
                </div>
            </div>

            <div className="op-header__center">
                <span className="op-header__live" />
                <div>
                    <b>Centro de Monitoreo Activo</b>
                    <span>Turno 1 - Sector Valle Central</span>
                </div>
            </div>

            <nav className="op-tabs">
                {TABS.map((t) => (
                    <button
                        key={t.label}
                        className={`op-tabs__item${t.to === pathname ? ' is-active' : ''}`}
                        title={t.to ? undefined : 'Próximamente'}
                        disabled={!t.to}
                        onClick={() => t.to && navigate(t.to)}
                    >
                        {t.label}
                    </button>
                ))}
            </nav>

            <div className="op-header__alerts">
                <TriangleAlert size={18} />
                <div>
                    <span>ALERTAS ACTIVAS</span>
                    <b>{activeAlerts == null ? '--' : pad2(activeAlerts)}</b>
                </div>
            </div>

            <div className="op-header__user">
                <div>
                    <b>{user?.fullName ?? 'Operador'}</b>
                    <span>Guardia Activa - C4 Tuluá</span>
                </div>
                <User size={18} fill="currentColor" />
                <button
                    className="op-header__logout"
                    title="Cerrar sesión"
                    aria-label="Cerrar sesión"
                    onClick={() => {
                        signOut();
                        navigate('/login', { replace: true });
                    }}
                >
                    <LogOut size={16} />
                </button>
            </div>
        </header>
    );
}

const MENU = [
    { label: 'Despacho Inmediato', icon: Diamond, to: '/operador' },
    { label: 'Mapa de Cuadrantes', icon: Waypoints, to: '/operador/cuadrantes' },
    { label: 'Registro Crítico', icon: Bell },
    { label: 'Línea 123 / PQRS', icon: Phone },
    { label: 'Protocolos y Rutas', icon: BookOpen }
];

export function OperatorSidebar({ activeAlerts }: { activeAlerts?: number }) {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    return (
        <aside className="op-side">
            <div className="op-side__head">
                <span>INCIDENTES ACTIVOS</span>
                <b>{activeAlerts ?? '--'}</b>
            </div>
            <nav className="op-side__menu">
                {MENU.map(({ label, icon: Icon, to }) => (
                    <button
                        key={label}
                        className={`op-side__item${to === pathname ? ' is-active' : ''}`}
                        title={to ? undefined : 'Próximamente'}
                        onClick={() => to && navigate(to)}
                    >
                        <Icon size={16} /> {label}
                    </button>
                ))}
            </nav>
            <div className="op-side__radio">
                <div>
                    <span>RED RADIOCOMUNICACIÓN</span>
                    <b>CH 09</b>
                </div>
                <p>
                    <Radio size={14} /> Repetidora Tres Esquinas: OK
                </p>
            </div>
        </aside>
    );
}

