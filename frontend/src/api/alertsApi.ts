/*
 * Servicios del ciudadano.
 *
 *   GET  /api/geo/reverse?lat=&lng=          -> ReverseGeocodeResult
 *   POST /api/alerts            (JSON)       -> Alert      ← camino crítico (< 3 s): sin archivos
 *   POST /api/alerts/{id}/attachments (multipart: file, durationSec) -> AttachmentMeta  (uno por archivo)
 *   GET  /api/alerts/{id}                    -> Alert
 *   GET  /api/alerts/mine                    -> Alert[]
 */
import { USE_MOCK } from '../config';
import { mockStore } from '../mock/mockStore';
import type { Alert, AttachmentMeta, CreateAlertRequest, GeoPoint, ReverseGeocodeResult } from '../types';
import { http, toQuery } from './http';

export const reverseGeocode = (point: GeoPoint): Promise<ReverseGeocodeResult> =>
    USE_MOCK
        ? mockStore.reverseGeocode(point)
        : http<ReverseGeocodeResult>(`/geo/reverse${toQuery({ lat: point.lat, lng: point.lng })}`);

export const createAlert = (req: CreateAlertRequest): Promise<Alert> =>
    USE_MOCK ? mockStore.createAlert(req) : http<Alert>('/alerts', { method: 'POST', body: JSON.stringify(req) });

export const uploadAttachment = (alertId: string, file: File, durationSec?: number): Promise<AttachmentMeta> => {
    if (USE_MOCK) return mockStore.uploadAttachment(alertId, file, durationSec);
    const form = new FormData();
    form.append('file', file, file.name);
    if (durationSec != null && isFinite(durationSec)) form.append('durationSec', String(Math.round(durationSec * 10) / 10));
    return http<AttachmentMeta>(`/alerts/${encodeURIComponent(alertId)}/attachments`, { method: 'POST', body: form });
};

export const getAlert = (id: string): Promise<Alert> =>
    USE_MOCK ? mockStore.getAlert(id) : http<Alert>(`/alerts/${encodeURIComponent(id)}`);

export const getMyAlerts = (): Promise<Alert[]> => (USE_MOCK ? mockStore.getMine() : http<Alert[]>('/alerts/mine'));
