import { useState } from 'react';
import { Clock3, History, Layers, ListFilter, MapPin } from 'lucide-react';
import { STATUS_LABEL, URGENCY_CODE } from '../../constants/catalog';
import type { Alert, Urgency } from '../../types';
import { timeAgoShort } from '../../utils/format';

interface Props {
    alerts: Alert[];
    loading: boolean;
    error: string | null;
    selectedId?: string;
    highlightId?: number | null;
    onSelect: (id: string) => void;
    onReload: () => void;
}

const FILTERS: (Urgency | 'ALL')[] = ['ALL', 'ALTA', 'MEDIA', 'BAJA'];

export default function IncidentQueue({ alerts, loading, error, selectedId, highlightId, onSelect, onReload }: Props) {
    const [filter, setFilter] = useState<Urgency | 'ALL'>('ALL');
    const shown = filter === 'ALL' ? alerts : alerts.filter((a) => a.urgency === filter);
    const nextFilter = () => setFilter(FILTERS[(FILTERS.indexOf(filter) + 1) % FILTERS.length]);

    return (
        <section className="panel queue">
            <header className="queue__head">
                <h3>Cola de Incidentes</h3>
                <span className="count-pill">{alerts.length} activos</span>
                <button className="icon-btn" onClick={onReload} title="Actualizar cola">
                    <History size={16} />
                </button>
                <button className={`icon-btn${filter !== 'ALL' ? ' is-on' : ''}`} onClick={nextFilter} title={`Filtro: ${filter === 'ALL' ? 'Todas' : filter}`}>
                    <ListFilter size={16} />
                </button>
            </header>
            {filter !== 'ALL' && <p className="queue__filter">Mostrando prioridad {filter}</p>}

            <div className="queue__list">
                {loading && alerts.length === 0 && <p className="state">Cargando cola…</p>}
                {error && <p className="state state--error">{error}</p>}
                {!loading && shown.length === 0 && !error && <p className="state">Sin incidentes en cola.</p>}
                {shown.map((a) => (
                    <button
                        key={a.id}
                        className={`q-item q-item--${a.urgency.toLowerCase()}${a.id === selectedId ? ' is-selected' : ''}${a.incidentId === highlightId ? ' is-new' : ''}`}
                        onClick={() => onSelect(a.id)}
                    >
                        <div className="q-item__top">
                            <span className="q-item__id">{a.id}</span>
                            <span className={`urg-badge urg-badge--${a.urgency.toLowerCase()}`}>
                                {URGENCY_CODE[a.urgency]} {a.urgency}
                            </span>
                            <span className={`q-item__time${a.urgency === 'ALTA' ? ' is-red' : ''}`}>
                                <Clock3 size={12} /> {timeAgoShort(a.createdAt)}
                            </span>
                        </div>
                        <b className="q-item__title">{a.title}</b>
                        {a.reportCount > 1 && (
                            <span className="q-item__group">
                                <Layers size={12} /> {a.reportCount} reportes del mismo hecho
                            </span>
                        )}
                        <span className="q-item__loc">
                            <MapPin size={12} /> {a.location.address} {a.location.neighborhood}
                        </span>
                        <span className="q-item__foot">
                            <span className={`state-pill state-pill--${a.status.toLowerCase()}`}>{STATUS_LABEL[a.status]}</span>
                            <small>{a.assignment}</small>
                        </span>
                    </button>
                ))}
            </div>
        </section>
    );
}
