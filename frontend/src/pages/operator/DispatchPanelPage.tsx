import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, Clock, LayoutGrid, Map as MapIcon, Search, ShieldCheck } from 'lucide-react';
import { getAlert } from '../../api/alertsApi';
import { getAlertQueue, getDispatchStats, getOperationalMap, getQuadrants } from '../../api/dispatchApi';
import OperationalMap from '../../components/map/OperationalMap';
import { SHIFT_WINDOWS } from '../../constants/catalog';
import { useAsync } from '../../hooks/useAsync';
import { subscribeAlerts } from '../../realtime/alertsSocket';
import type { Alert, DispatchFilters } from '../../types';
import AlertDossier from './AlertDossier';
import IncidentQueue from './IncidentQueue';
import { OperatorHeader, OperatorSidebar } from './OperatorChrome';
import StatCards from './StatCards';

/** Panel de Despacho de Operadores (policía / entes de emergencia). */
export default function DispatchPanelPage() {
    const [params, setParams] = useSearchParams();
    const [filters, setFilters] = useState<DispatchFilters>({ quadrantId: 'ALL', window: 'ACTUAL' });
    const [showHeat, setShowHeat] = useState(true);
    const [search, setSearch] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const [highlightId, setHighlightId] = useState<number | null>(null);
    const [extra, setExtra] = useState<Alert | null>(null);

    const selectedId = params.get('radicado') ?? undefined;
    const select = (id: string) => setParams({ radicado: id }, { replace: true });

    const quadrants = useAsync(getQuadrants, []);
    const stats = useAsync(() => getDispatchStats(filters), [filters]);
    const queue = useAsync(() => getAlertQueue(filters), [filters]);
    const mapData = useAsync(() => getOperationalMap(filters), [filters]);

    // Si el radicado pedido no está en la cola filtrada (otro cuadrante o atendido), se busca aparte.
    const inQueue = queue.data?.find((a) => a.id === selectedId);
    useEffect(() => {
        if (!selectedId || inQueue || queue.loading) return;
        let alive = true;
        getAlert(selectedId)
            .then((a) => alive && setExtra(a))
            .catch(() => alive && setExtra(null));
        return () => {
            alive = false;
        };
    }, [selectedId, inQueue, queue.loading]);

    // Selecciona el primero de la cola si no hay selección.
    useEffect(() => {
        if (!selectedId && queue.data?.length) select(queue.data[0].id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queue.data, selectedId]);

    // Tiempo real: recarga al llegar alertas nuevas o cambios.
    const reloadRef = useRef(() => {});
    reloadRef.current = () => {
        stats.reload();
        queue.reload();
        mapData.reload();
    };
    useEffect(() => {
        let t: ReturnType<typeof setTimeout>;
        return subscribeAlerts((ev) => {
            clearTimeout(t);
            t = setTimeout(() => reloadRef.current(), 250);
            if (ev.type === 'ALERT_CREATED') {
                setToast(
                    ev.alert.reportCount > 1
                        ? `Nuevo reporte ${ev.alert.id} agrupado (${ev.alert.reportCount} reportes): ${ev.alert.title}`
                        : `Nueva alerta ${ev.alert.id}: ${ev.alert.title}`
                );
                setHighlightId(ev.alert.incidentId);
            }
        });
    }, []);

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(t);
    }, [toast]);

    const queueList = useMemo(() => {
        const list = queue.data ?? [];
        const s = search.trim().toLowerCase();
        if (!s) return list;
        return list.filter((a) => `${a.id} ${a.title} ${a.location.address} ${a.location.neighborhood}`.toLowerCase().includes(s));
    }, [queue.data, search]);

    const selected = inQueue ?? (extra?.id === selectedId ? extra : null);

    const onUpdated = (a: Alert) => {
        queue.setData((list) => (list ? list.map((x) => (x.id === a.id ? a : x)) : list));
        if (extra?.id === a.id) setExtra(a);
        stats.reload();
        if (a.status === 'ATENDIDA') setExtra(a);
    };

    return (
        <div className="op">
            <OperatorHeader activeAlerts={stats.data?.activeAlerts} />
            <div className="op__body">
                <OperatorSidebar activeAlerts={stats.data?.activeAlerts} />
                <main className="op__main">
                    <div className="op-filters">
                        <div className="op-filters__group">
                            <label className="select">
                                <LayoutGrid size={14} />
                                <span>CUADRANTE:</span>
                                <select value={filters.quadrantId} onChange={(e) => setFilters((f) => ({ ...f, quadrantId: e.target.value }))}>
                                    <option value="ALL">Todos los cuadrantes</option>
                                    {quadrants.data?.map((q) => (
                                        <option key={q.id} value={q.id}>
                                            Cuadrante {q.number} - {q.name}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={14} />
                            </label>
                            <label className="select">
                                <Clock size={14} />
                                <span>VENTANA:</span>
                                <select value={filters.window} onChange={(e) => setFilters((f) => ({ ...f, window: e.target.value }))}>
                                    {SHIFT_WINDOWS.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={14} />
                            </label>
                        </div>
                        <div className="op-filters__group">
                            {searchOpen && (
                                <input
                                    className="input input--sm"
                                    autoFocus
                                    placeholder="Buscar radicado o dirección…"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            )}
                            <button className="icon-btn icon-btn--box" onClick={() => setSearchOpen((v) => !v)} aria-label="Buscar">
                                <Search size={16} />
                            </button>
                            <span className="online-badge">
                                <ShieldCheck size={14} />
                                <span>
                                    DESPACHO C4
                                    <br />
                                    MODO EN LÍNEA
                                </span>
                            </span>
                        </div>
                    </div>

                    <StatCards stats={stats.data} />

                    <div className="op-grid">
                        <IncidentQueue
                            alerts={queueList}
                            loading={queue.loading}
                            error={queue.error}
                            selectedId={selectedId}
                            highlightId={highlightId}
                            onSelect={select}
                            onReload={() => reloadRef.current()}
                        />

                        <section className="panel op-mapcol">
                            <h3 className="op-mapcol__title">
                                <MapIcon size={18} /> Mapa Operativo Municipal
                            </h3>
                            <label className="switch">
                                <span>CAPA CALOR (HEATMAP):</span>
                                <input type="checkbox" checked={showHeat} onChange={(e) => setShowHeat(e.target.checked)} />
                                <i />
                            </label>
                            <div className="legend">
                                <span>
                                    <i className="dot dot--navy" /> Cuadrantes {mapData.data?.quadrantsRange ?? '1 al 5'}
                                </span>
                                <span>
                                    <i className="dash" /> Eje Río Tuluá
                                </span>
                                <span>
                                    <i className="dot dot--red" /> {stats.data?.activeAlerts ?? '--'} incidentes activos
                                </span>
                                <b>EPSG: 4326 WGS84</b>
                            </div>
                            <OperationalMap
                                alerts={queue.data ?? []}
                                units={mapData.data?.units ?? []}
                                heat={mapData.data?.heat ?? []}
                                showHeat={showHeat}
                                selectedId={selectedId}
                                onSelect={select}
                            />
                        </section>

                        <AlertDossier alert={selected} loading={queue.loading} onUpdated={onUpdated} onToast={setToast} onChanged={() => reloadRef.current()} />
                    </div>
                </main>
            </div>
            {toast && <div className="toast toast--op">{toast}</div>}
        </div>
    );
}
