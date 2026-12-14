import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ClipboardList, Clock3, MapPin } from 'lucide-react';
import { getMyAlerts } from '../../api/alertsApi';
import CitizenShell from '../../components/citizen/CitizenShell';
import { INCIDENT_TYPE_LABEL, STATUS_LABEL, URGENCY_CODE } from '../../constants/catalog';
import { useAsync } from '../../hooks/useAsync';
import { subscribeAlerts } from '../../realtime/alertsSocket';
import { formatDateLong } from '../../utils/format';

/** Historial del ciudadano: sus radicados con el estado actualizado en vivo. */
export default function HistoryPage() {
    const { data, setData, loading, error, reload } = useAsync(getMyAlerts, []);

    useEffect(
        () =>
            subscribeAlerts((ev) => {
                setData((list) => {
                    if (!list) return list;
                    const found = list.some((a) => a.id === ev.alert.id);
                    return found ? list.map((a) => (a.id === ev.alert.id ? ev.alert : a)) : [ev.alert, ...list];
                });
            }, 'citizen'),
        [setData]
    );

    return (
        <CitizenShell subtitle="TULUÁ • MIS REPORTES">
            <section className="card">
                <h2 className="card__title">
                    <ClipboardList size={20} /> Mis reportes
                </h2>
                <p className="card__lead">Seguimiento de sus radicados. El estado se actualiza en tiempo real.</p>
                {loading && !data && <div className="state">Cargando…</div>}
                {error && (
                    <div className="state state--error">
                        {error}
                        <button className="btn btn--soft" onClick={reload}>
                            Reintentar
                        </button>
                    </div>
                )}
                {data && data.length === 0 && (
                    <div className="state">
                        Aún no ha realizado reportes.
                        <Link to="/reportar" className="btn btn--navy">
                            Reportar un incidente
                        </Link>
                    </div>
                )}
                <div className="history">
                    {data?.map((a) => (
                        <Link key={a.id} to={`/alerta/${a.id}`} className="history__item">
                            <div className="history__top">
                                <b>{a.id}</b>
                                <span className={`urg-badge urg-badge--${a.urgency.toLowerCase()}`}>
                                    {URGENCY_CODE[a.urgency]} {a.urgency}
                                </span>
                                <span className={`state-pill state-pill--${a.status.toLowerCase()}`}>{STATUS_LABEL[a.status]}</span>
                            </div>
                            <span className="history__title">{INCIDENT_TYPE_LABEL[a.type]}</span>
                            <small>
                                <MapPin size={12} /> {a.location.address}
                            </small>
                            <small>
                                <Clock3 size={12} /> {formatDateLong(a.createdAt)}
                            </small>
                            <ChevronRight size={18} className="history__chev" />
                        </Link>
                    ))}
                </div>
            </section>
        </CitizenShell>
    );
}
