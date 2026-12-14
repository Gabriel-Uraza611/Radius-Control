// Mock only when explicitly requested, so a missing .env never hides the real backend
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
export const MAP_CENTER: [number, number] = [4.0847, -76.1954];
export const TOKEN_KEY = 'rc_token';
export const UNAUTHORIZED_EVENT = 'rc:unauthorized';