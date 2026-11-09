/**
 * Configuración global del frontend.
 *
 * USE_MOCK = true  -> todos los servicios de src/api responden con datos estáticos (src/mock).
 * USE_MOCK = false -> los servicios llaman a la API real (API_BASE) y al WebSocket (WS_URL).
 *
 * Para conectar el backend crea un archivo `.env.local` con:
 *   VITE_USE_MOCK=false
 *   VITE_API_URL=/api            (opcional)
 */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
export const API_BASE = import.meta.env.VITE_API_URL ?? '/api';
export const WS_URL =
    import.meta.env.VITE_WS_URL ??
    `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`;

/** Centro de Tuluá (Valle del Cauca). */
export const MAP_CENTER: [number, number] = [4.0847, -76.1954];
export const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION = '&copy; OpenStreetMap';

export const EMERGENCY_LINE = '123';
export const DESCRIPTION_MAX = 200;

export const TOKEN_KEY = 'rc_token';
export const DRAFT_KEY = 'rc_report_draft';
export const UNAUTHORIZED_EVENT = 'rc:unauthorized';
