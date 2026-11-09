/*
 * Servicios del ciudadano.
 * Cada función decide entre datos estáticos (USE_MOCK) o la API real.
 *
 * Endpoints esperados del backend:
 *   GET  /api/geo/reverse?lat={lat}&lng={lng}  -> ReverseGeocodeResult
 *   POST /api/alerts  (multipart/form-data)     -> Alert
 *        parte "data"  : CreateAlertRequest (application/json)
 *        parte "files" : 0..n archivos (imagen / video / audio)
 *   GET  /api/alerts/{id}                       -> Alert
 */
import { USE_MOCK } from '../config';
import { mockStore } from '../mock/mockStore';
import type { Alert, CreateAlertRequest, GeoPoint, ReverseGeocodeResult } from '../types';
import { http, toQuery } from './http';

export const reverseGeocode = (point: GeoPoint): Promise<ReverseGeocodeResult> =>
    USE_MOCK
        ? mockStore.reverseGeocode(point)
        : http<ReverseGeocodeResult>(`/geo/reverse${toQuery({ lat: point.lat, lng: point.lng })}`);

export const createAlert = (req: CreateAlertRequest, files: File[] = []): Promise<Alert> => {
    if (USE_MOCK) return mockStore.createAlert(req);

    const form = new FormData();
    form.append('data', new Blob([JSON.stringify(req)], { type: 'application/json' }));
    files.forEach((f) => form.append('files', f, f.name));
    return http<Alert>('/alerts', { method: 'POST', body: form });
};

export const getAlert = (id: string): Promise<Alert> =>
    USE_MOCK ? mockStore.getAlert(id) : http<Alert>(`/alerts/${encodeURIComponent(id)}`);
