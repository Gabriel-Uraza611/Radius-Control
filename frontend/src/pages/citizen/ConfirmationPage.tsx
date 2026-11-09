import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Asterisk, BellPlus, Check, Clock3, Copy, Eye, Info, MapPin, Shield, ShieldCheck, Timer, TriangleAlert } from 'lucide-react';
import { getAlert } from '../../api/alertsApi';
import CitizenShell from '../../components/citizen/CitizenShell';
import MiniMap from '../../components/map/MiniMap';
import { INCIDENT_TYPE_LABEL, STATUS_LABEL, URGENCY_CODE } from '../../constants/catalog';
import { EMERGENCY_LINE, USE_MOCK } from '../../config';
import { useAsync } from '../../hooks/useAsync';
import type { Alert } from '../../types';
import { formatDateLong } from '../../utils/format';

/** Pantalla "¡Alerta Recibida con Éxito!" con la ficha de despacho del radicado. */
export default function ConfirmationPage() {
    const { id = '' } = useParams();
    const navigate = useNavigate();
    const passed = (useLocation().state as { alert?: Alert } | null)?.alert;
    const { data, loading, error } = useAsync(() => (passed && passed.id === id ? Promise.resolve(passed) : getAlert(id)), [id]);
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(id);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            /* noop */
        }
    };

    if (loading) {
        return (
            <CitizenShell subtitle="DETALLE DE ALERTA" back>
                <div className="state">Cargando radicado…</div>
            </CitizenShell>
        );
    }

    if (error || !data) {
        return (
            <CitizenShell subtitle="DETALLE DE ALERTA" back>
                <div className="state state--error">
                    {error ?? 'Radicado no encontrado'}
                    <Link to="/reportar" className="btn btn--navy">
                        Crear nueva alerta
                    </Link>
                </div>
            </CitizenShell>
        );
    }

    const a = data;
    return (
        <CitizenShell subtitle="DETALLE DE ALERTA" back>
            <section className="success">
                <span className="success__icon">
                    <Check size={34} strokeWidth={3} />
                </span>
                <h1>¡Alerta Recibida con Éxito!</h1>
                <p>
                    Tu reporte ha sido ingresado en el <b>sistema central de Tuluá</b>.
                </p>
            </section>

            <section className="card radicado">
                <small>NÚMERO DE RADICADO OFICIAL</small>
                <div className="radicado__num">
                    <span>{a.id}</span>
                    <button onClick={copy} aria-label="Copiar radicado" title={copied ? 'Copiado' : 'Copiar'}>
                        {copied ? <Check size={16} /> : <Copy size={16} />}
                    </button>
                </div>
                <span className="radicado__date">
                    <Clock3 size={14} /> {formatDateLong(a.createdAt)}
                </span>
            </section>

            <section className="card ficha">
                <div className="ficha__head">
                    <span className="ficha__title">
                        <ShieldCheck size={16} /> Ficha de Despacho Ciudadano
                    </span>
                    <span className="status-pill">
                        <span className="status-pill__dot" /> Estado: {STATUS_LABEL[a.status]}
                    </span>
                </div>

                <div className="ficha__grid">
                    <div>
                        <small className="label">TIPO DE INCIDENTE</small>
                        <div className="ficha__type">
                            <TriangleAlert size={16} />
                            <b>{a.title || INCIDENT_TYPE_LABEL[a.type]}</b>
                        </div>
                    </div>
                    <div className="ficha__prio">
                        <small className="label">PRIORIDAD</small>
                        <span className={`urg-badge urg-badge--${a.urgency.toLowerCase()}`}>
                            {URGENCY_CODE[a.urgency]} {a.urgency}
                        </span>
                    </div>
                </div>

                <small className="label">UBICACIÓN REGISTRADA</small>
                <div className="ficha__box">
                    <MapPin size={18} />
                    <div>
                        <b>{a.location.address}</b>
                        <span>
                            {a.location.reference || a.location.neighborhood} (Valle del Cauca)
                        </span>
                    </div>
                </div>

                <MiniMap point={a.location} />

                <div className="ficha__box ficha__box--plain">
                    <Shield size={18} />
                    <div>
                        <small className="label">CUADRANTE POLICIAL ASIGNADO</small>
                        <b>
                            Cuadrante {a.quadrant.number} ({a.quadrant.zone})
                        </b>
                    </div>
                </div>
                <div className="ficha__box ficha__box--blue">
                    <Timer size={18} />
                    <div>
                        <small className="label">TIEMPO ESTIMADO DE LLEGADA</small>
                        <b>
                            Atención estimada en {a.etaMinutes.min}-{a.etaMinutes.max} minutos
                        </b>
                    </div>
                </div>
            </section>

            {USE_MOCK && (
                <div className="notice notice--yellow">
                    <Info size={18} />
                    <span>
                        <b>MODO SIMULACIÓN ACTIVO</b>
                        AVISO: Este reporte hace parte de un entorno de demostración, no se notificó a ninguna entidad oficial de
                        socorro o policía.
                    </span>
                </div>
            )}

            <button className="btn btn--navy btn--block btn--lg" onClick={() => navigate(`/operador?radicado=${a.id}`)}>
                <Eye size={18} /> Ver en el panel de seguimiento
            </button>
            <Link to="/reportar" className="btn btn--soft btn--block btn--lg">
                <BellPlus size={18} /> Crear nueva alerta
            </Link>

            <p className="hint hint--center">
                ¿Te encuentras en <b>una situación de peligro inminente</b>?
            </p>
            <a className="btn btn--red-soft btn--block" href={`tel:${EMERGENCY_LINE}`}>
                <Asterisk size={18} /> Llamar a línea directa de emergencias {EMERGENCY_LINE}
            </a>
        </CitizenShell>
    );
}
