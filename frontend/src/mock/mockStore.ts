/*
 * "Servidor" simulado en memoria + localStorage.
 * Imita las respuestas de la API mientras no exista backend.
 * Las alertas creadas desde la vista ciudadana aparecen en el panel de despacho
 * (incluso en otra pestaña, vía BroadcastChannel).
 */
import type {
    Alert,
    AttachmentMeta,
    AlertEvent,
    AlertStatus,
    CreateAlertRequest,
    DispatchFilters,
    DispatchStats,
    GeoPoint,
    NotifyEntity,
    OperationalMapData,
    QuadrantDetail,
    QuadrantUpdate,
    QuadrantUpdateResult,
    ReverseGeocodeResult
} from '../types';
import { INCIDENT_TYPE_LABEL } from '../constants/catalog';
import { BASE_HEAT, BASE_STATS, PLACES, QUADRANTS, seedAlerts, seedUnits } from './seed';

const STORE_KEY = 'rc_mock_alerts_v3';
const LATENCY_MS = 350;

type Listener = (e: AlertEvent) => void;
const listeners = new Set<Listener>();

const channel: BroadcastChannel | null = (() => {
    try {
        return new BroadcastChannel('rc-mock-alerts');
    } catch {
        return null;
    }
})();

const load = (): Alert[] => {
    try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) return JSON.parse(raw) as Alert[];
    } catch {
        /* noop */
    }
    return seedAlerts().map(withIncident);
};

/** En modo estático cada radicado es su propio incidente. */
function withIncident(a: Omit<Alert, 'incidentId' | 'reportCount' | 'linkedAlerts'>): Alert {
    return {
        ...a,
        incidentId: Number(a.id.replace(/\D/g, '')) || 0,
        reportCount: 1,
        linkedAlerts: [
            { id: a.id, fullName: a.reporter.fullName, phone: a.reporter.phone, createdAt: a.createdAt, urgency: a.urgency }
        ]
    };
}

let alerts: Alert[] = load();

/** Los mismos 5 rectángulos aproximados de la migración V3. */
const rect = (s: number, w: number, n: number, e: number): [number, number][] => [[s, w], [s, e], [n, e], [n, w]];
let quadrantGeometry: QuadrantDetail[] = QUADRANTS.map((q) => ({
    ...q,
    etaMinMinutes: 10,
    etaMaxMinutes: 15,
    official: false,
    polygon: ({ C1: rect(4.092, -76.225, 4.11, -76.165), C2: rect(4.078, -76.225, 4.092, -76.203), C3: rect(4.078, -76.188, 4.092, -76.165), C4: rect(4.078, -76.203, 4.092, -76.188), C5: rect(4.06, -76.225, 4.078, -76.165) } as Record<string, [number, number][]>)[q.id]
}));
const mine = new Set<string>(alerts.slice(0, 2).map((a) => a.id));
const units = seedUnits();

const persist = () => {
    try {
        localStorage.setItem(STORE_KEY, JSON.stringify(alerts));
    } catch {
        /* noop */
    }
};

const emit = (event: AlertEvent, broadcast = true) => {
    listeners.forEach((l) => l(event));
    if (broadcast) channel?.postMessage(event);
};

channel?.addEventListener('message', (msg: MessageEvent<AlertEvent>) => {
    const ev = msg.data;
    const idx = alerts.findIndex((a) => a.id === ev.alert.id);
    if (idx >= 0) alerts[idx] = ev.alert;
    else alerts = [ev.alert, ...alerts];
    emit(ev, false);
});

const delay = <T>(value: T, ms = LATENCY_MS): Promise<T> =>
    new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));

const fail = (message: string) =>
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error(message)), LATENCY_MS));

const distance = (a: GeoPoint, b: GeoPoint) => Math.hypot(a.lat - b.lat, a.lng - b.lng);

const nextId = () => {
    const max = alerts.reduce((m, a) => Math.max(m, Number(a.id.replace(/\D/g, '')) || 0), 100);
    return `RC-${max + 1}`;
};

const matches = (a: Alert, f?: DispatchFilters) => !f || f.quadrantId === 'ALL' || a.quadrant.id === f.quadrantId;

const updateAlert = (id: string, patch: Partial<Alert>) => {
    const idx = alerts.findIndex((a) => a.id === id);
    if (idx < 0) return null;
    alerts[idx] = { ...alerts[idx], ...patch };
    persist();
    emit({ type: 'ALERT_UPDATED', alert: alerts[idx] });
    return alerts[idx];
};

export const mockStore = {
    subscribe(listener: Listener) {
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    },

    reverseGeocode(point: GeoPoint): Promise<ReverseGeocodeResult> {
        const nearest = [...PLACES].sort((a, b) => distance(a, point) - distance(b, point))[0];
        const { lat: _lat, lng: _lng, ...rest } = nearest;
        return delay(rest, 150);
    },

    createAlert(req: CreateAlertRequest): Promise<Alert> {
        const place = [...PLACES].sort((a, b) => distance(a, req.location) - distance(b, req.location))[0];
        const alert: Alert = withIncident({
            id: nextId(),
            title: INCIDENT_TYPE_LABEL[req.type],
            type: req.type,
            urgency: req.urgency,
            status: 'RECIBIDA',
            createdAt: new Date().toISOString(),
            location: { ...req.location, neighborhood: req.location.reference || place.neighborhood },
            quadrant: place.quadrant,
            description: req.description,
            attachments: [],
            reporter: {
                fullName: 'Ciudadano de prueba',
                phone: '3001234567',
                documentMasked: '******4567',
                gpsValidated: req.location.source === 'GPS',
                accuracyM: req.location.accuracyM
            },
            etaMinutes: req.urgency === 'ALTA' ? { min: 8, max: 12 } : req.urgency === 'MEDIA' ? { min: 12, max: 20 } : { min: 20, max: 35 },
            assignment: req.location.source === 'GPS' ? 'GPS Validado' : 'Ubicación manual'
        });
        alerts = [alert, ...alerts];
        mine.add(alert.id);
        persist();
        emit({ type: 'ALERT_CREATED', alert });
        return delay(alert, 600);
    },

    uploadAttachment(alertId: string, file: File, durationSec?: number): Promise<AttachmentMeta> {
        const kind = file.type.startsWith('audio') ? 'AUDIO' : file.type.startsWith('video') ? 'VIDEO' : 'IMAGEN';
        const meta: AttachmentMeta = { id: `att-${Date.now()}`, name: file.name, kind, sizeBytes: file.size, durationSec };
        const a = alerts.find((x) => x.id === alertId);
        if (a) updateAlert(alertId, { attachments: [...a.attachments, meta] });
        return delay(meta, 500);
    },

    getMine(): Promise<Alert[]> {
        return delay(alerts.filter((a) => mine.has(a.id)));
    },

    getAlert(id: string): Promise<Alert> {
        const a = alerts.find((x) => x.id === id);
        return a ? delay(a) : fail(`No existe el radicado ${id}`);
    },

    getQuadrants() {
        return delay(QUADRANTS, 100);
    },

    getQueue(filters: DispatchFilters): Promise<Alert[]> {
        const list = alerts
            .filter((a) => a.status !== 'ATENDIDA' && matches(a, filters))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return delay(list);
    },

    getStats(filters: DispatchFilters): Promise<DispatchStats> {
        const scoped = alerts.filter((a) => matches(a, filters));
        const active = scoped.filter((a) => a.status !== 'ATENDIDA');
        const high = active.filter((a) => a.urgency === 'ALTA');
        const stats: DispatchStats = {
            totalToday: BASE_STATS.totalBeforeSeed + scoped.length,
            totalDeltaPct: BASE_STATS.totalDeltaPct,
            highPriority: high.length + 5,
            highInDispatch: high.filter((a) => a.status === 'EN_REVISION').length + 2,
            unattended: active.filter((a) => a.status === 'RECIBIDA').length,
            avgQueueMinutes: BASE_STATS.avgQueueMinutes,
            enRoute: 12 + units.filter((u) => u.status !== 'DISPONIBLE').length,
            activeAlerts: active.length + 2,
            unitsAvailable: BASE_STATS.unitsAvailable
        };
        return delay(stats);
    },

    getOperationalMap(filters: DispatchFilters): Promise<OperationalMapData> {
        const active = alerts.filter((a) => a.status !== 'ATENDIDA' && matches(a, filters));
        return delay({
            units,
            heat: [
                ...BASE_HEAT,
                ...active.map((a) => ({
                    lat: a.location.lat,
                    lng: a.location.lng,
                    weight: a.urgency === 'ALTA' ? 1 : a.urgency === 'MEDIA' ? 0.6 : 0.35
                }))
            ],
            patrolsActive: 12,
            quadrantsRange: '1 al 5'
        });
    },

    updateStatus(id: string, status: AlertStatus): Promise<Alert> {
        const a = updateAlert(id, { status });
        return a ? delay(a, 200) : fail('Radicado no encontrado');
    },

    dispatchUnit(id: string): Promise<Alert> {
        const current = alerts.find((x) => x.id === id);
        if (!current) return fail('Radicado no encontrado');
        const a = updateAlert(id, {
            status: current.status === 'RECIBIDA' ? 'EN_REVISION' : current.status,
            assignment: `Unidad Cuadrante ${current.quadrant.number} despachada`
        });
        return delay(a!);
    },

    notify(id: string, entity: NotifyEntity): Promise<{ ok: true; message: string }> {
        const label = entity === 'CELSIA' ? 'Celsia Energía' : 'Bomberos Tuluá';
        return delay({ ok: true as const, message: `${label} notificado para ${id}` });
    },

    addLog(id: string, note: string): Promise<{ ok: true; message: string }> {
        return delay({ ok: true as const, message: `Novedad registrada en ${id}: "${note.slice(0, 40)}"` });
    },

    getQuadrantGeometry(): Promise<QuadrantDetail[]> {
        return delay(quadrantGeometry);
    },

    updateQuadrant(id: string, body: QuadrantUpdate): Promise<QuadrantUpdateResult> {
        const current = quadrantGeometry.find((q) => q.id === id);
        if (!current) return fail(`No existe el cuadrante ${id}`);
        const updated: QuadrantDetail = { ...current, ...body, updatedAt: new Date().toISOString(), updatedBy: 'Operador (demo)' };
        quadrantGeometry = quadrantGeometry.map((q) => (q.id === id ? updated : q));
        return delay({ quadrant: updated, warnings: [] });
    },

    /** Restablece los datos de demostración. */
    reset() {
        alerts = seedAlerts().map(withIncident);
        persist();
    }
};
