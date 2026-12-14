/*
 * Servicios del panel de despacho (operadores / entes de emergencia).
 *
 * Endpoints esperados del backend:
 *   GET   /api/quadrants                                   -> Quadrant[]
 *   GET   /api/dispatch/stats?quadrant={id}&window={id}    -> DispatchStats
 *   GET   /api/dispatch/queue?quadrant={id}&window={id}    -> Alert[]   (activas, más recientes primero)
 *   GET   /api/dispatch/map?quadrant={id}&window={id}      -> OperationalMapData
 *   PATCH /api/alerts/{id}/status   { status }             -> Alert
 *   POST  /api/alerts/{id}/dispatch                        -> Alert
 *   POST  /api/alerts/{id}/notify   { entity }             -> { ok, message }
 *   POST  /api/alerts/{id}/log      { note }               -> { ok, message }
 *   POST  /api/alerts/{id}/unlink                          -> Alert  (separa un reporte mal agrupado)
 *   GET   /api/quadrants/geometry                          -> QuadrantDetail[]
 *   PUT   /api/quadrants/{id}       QuadrantUpdate          -> QuadrantUpdateResult
 *   WS    /ws  (STOMP)  topic /topic/alerts                -> AlertEvent
 */
import { USE_MOCK } from '../config';
import { mockStore } from '../mock/mockStore';
import type {
    Alert,
    AlertStatus,
    DispatchFilters,
    DispatchStats,
    NotifyEntity,
    OperationalMapData,
    Quadrant,
    QuadrantDetail,
    QuadrantUpdate,
    QuadrantUpdateResult
} from '../types';
import { http, toQuery } from './http';

type Ack = { ok: true; message: string };

const q = (f: DispatchFilters) => toQuery({ quadrant: f.quadrantId === 'ALL' ? undefined : f.quadrantId, window: f.window });

export const getQuadrants = (): Promise<Quadrant[]> =>
    USE_MOCK ? mockStore.getQuadrants() : http<Quadrant[]>('/quadrants');

export const getDispatchStats = (f: DispatchFilters): Promise<DispatchStats> =>
    USE_MOCK ? mockStore.getStats(f) : http<DispatchStats>(`/dispatch/stats${q(f)}`);

export const getAlertQueue = (f: DispatchFilters): Promise<Alert[]> =>
    USE_MOCK ? mockStore.getQueue(f) : http<Alert[]>(`/dispatch/queue${q(f)}`);

export const getOperationalMap = (f: DispatchFilters): Promise<OperationalMapData> =>
    USE_MOCK ? mockStore.getOperationalMap(f) : http<OperationalMapData>(`/dispatch/map${q(f)}`);

export const updateAlertStatus = (id: string, status: AlertStatus): Promise<Alert> =>
    USE_MOCK
        ? mockStore.updateStatus(id, status)
        : http<Alert>(`/alerts/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });

export const dispatchUnit = (id: string): Promise<Alert> =>
    USE_MOCK ? mockStore.dispatchUnit(id) : http<Alert>(`/alerts/${encodeURIComponent(id)}/dispatch`, { method: 'POST' });

export const notifyEntity = (id: string, entity: NotifyEntity): Promise<Ack> =>
    USE_MOCK
        ? mockStore.notify(id, entity)
        : http<Ack>(`/alerts/${encodeURIComponent(id)}/notify`, { method: 'POST', body: JSON.stringify({ entity }) });

export const addLogEntry = (id: string, note: string): Promise<Ack> =>
    USE_MOCK
        ? mockStore.addLog(id, note)
        : http<Ack>(`/alerts/${encodeURIComponent(id)}/log`, { method: 'POST', body: JSON.stringify({ note }) });

export const unlinkAlert = (id: string): Promise<Alert> =>
    USE_MOCK
        ? Promise.reject(new Error('En modo de datos estáticos no hay reportes agrupados'))
        : http<Alert>(`/alerts/${encodeURIComponent(id)}/unlink`, { method: 'POST' });

export const getQuadrantGeometry = (): Promise<QuadrantDetail[]> =>
    USE_MOCK ? mockStore.getQuadrantGeometry() : http<QuadrantDetail[]>('/quadrants/geometry');

export const updateQuadrant = (id: string, body: QuadrantUpdate): Promise<QuadrantUpdateResult> =>
    USE_MOCK
        ? mockStore.updateQuadrant(id, body)
        : http<QuadrantUpdateResult>(`/quadrants/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) });
