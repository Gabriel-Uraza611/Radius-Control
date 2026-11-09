const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const pad = (n: number) => String(n).padStart(2, '0');

/** "18 de Mayo, 2024 • 14:32 COT" */
export function formatDateLong(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()} de ${MONTHS[d.getMonth()]}, ${d.getFullYear()} • ${pad(d.getHours())}:${pad(d.getMinutes())} COT`;
}

/** "3m", "2h", "1d" */
export function timeAgoShort(iso: string, now = Date.now()): string {
    const min = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
    if (min < 60) return `${min}m`;
    const h = Math.round(min / 60);
    if (h < 24) return `${h}h`;
    return `${Math.round(h / 24)}d`;
}

export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "0:18s" */
export function formatDuration(sec?: number): string {
    if (sec == null || !isFinite(sec)) return '--';
    const s = Math.round(sec);
    return `${Math.floor(s / 60)}:${pad(s % 60)}s`;
}

/** "00:18" */
export function formatClock(sec?: number): string {
    if (sec == null || !isFinite(sec)) return '00:00';
    const s = Math.round(sec);
    return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** "4.0847° N, 76.1954° W" */
export function formatCoords(lat: number, lng: number): string {
    return `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? 'E' : 'W'}`;
}

export const pad2 = pad;
