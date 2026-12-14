/**
 * Configuración global del frontend.
 *
 * Por defecto usa la API real (backend Spring Boot vía el proxy de Vite → localhost:8080).
 * Para trabajar sin backend, con datos estáticos (src/mock), crea `.env.local` con:
 *   VITE_USE_MOCK=true
 */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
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

/** Límites de evidencias por reporte (deben coincidir con el backend). */
export const ATTACHMENT_LIMITS = { IMAGEN: 2, VIDEO: 1, AUDIO: 1 } as const;
export const MAX_MEDIA_SECONDS = 60;

export const TOKEN_KEY = 'rc_token';
export const DRAFT_KEY = 'rc_report_draft';
export const UNAUTHORIZED_EVENT = 'rc:unauthorized';
