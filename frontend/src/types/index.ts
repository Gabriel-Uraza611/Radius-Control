/*
 * Contratos de datos entre el frontend y la API.
 * El backend debe devolver/recibir JSON con exactamente esta forma.
 */

export type IncidentType = 'INSEGURIDAD' | 'EMERGENCIA_MEDICA' | 'ACCIDENTE_VIAL' | 'RIESGO_VIA' | 'OTRO';
export type Urgency = 'ALTA' | 'MEDIA' | 'BAJA';
export type AlertStatus = 'RECIBIDA' | 'EN_REVISION' | 'ATENDIDA';
export type LocationSource = 'GPS' | 'MAPA';
export type AttachmentKind = 'IMAGEN' | 'VIDEO' | 'AUDIO';

export interface GeoPoint {
    lat: number;
    lng: number;
}

export interface Quadrant {
    id: string; // "C4"
    number: number; // 4
    name: string; // "Centro"
    zone: string; // "Zona Centro - Río Tuluá"
    station: string; // "Estación Central Tuluá"
}

/** GET /geo/reverse?lat=&lng= */
export interface ReverseGeocodeResult {
    address: string; // "Cra. 26 con Cll. 27, Centro, Tuluá"
    landmark: string; // "Parque Céspedes / Río Tuluá"
    sector: string; // "Sector Centro"
    neighborhood: string; // "Barrio Centro"
    quadrant: Quadrant;
}

export interface AlertLocation extends GeoPoint {
    address: string;
    neighborhood?: string;
    reference?: string; // barrio o sector escrito por el ciudadano
    source: LocationSource;
    accuracyM?: number;
}

export interface AttachmentMeta {
    id: string;
    name: string;
    kind: AttachmentKind;
    sizeBytes: number;
    durationSec?: number;
    url?: string; // URL pública una vez el backend guarde el archivo
}

/** Adjunto en el navegador antes de enviarse (incluye el File real). */
export interface DraftAttachment extends AttachmentMeta {
    file?: File;
    previewUrl?: string;
}

/** POST /alerts  (multipart: parte "data" = este JSON, partes "files" = archivos) */
export interface CreateAlertRequest {
    type: IncidentType;
    urgency: Urgency;
    location: AlertLocation;
    description: string;
    attachments: AttachmentMeta[];
}

export interface Reporter {
    anonymous: boolean;
    deviceId: string;
    gpsValidated: boolean;
    accuracyM?: number;
}

export interface Alert {
    id: string; // "RC-105" (número de radicado)
    title: string; // "Inseguridad / Riesgo vial"
    type: IncidentType;
    urgency: Urgency;
    status: AlertStatus;
    createdAt: string; // ISO-8601
    location: AlertLocation;
    quadrant: Quadrant;
    description: string;
    attachments: AttachmentMeta[];
    reporter: Reporter;
    etaMinutes: { min: number; max: number };
    assignment?: string; // "GPS Validado", "Ambulancia AM-02 asignada"
}

export interface DispatchFilters {
    quadrantId: string; // 'ALL' o id de cuadrante
    window: string; // id de ventana de turno
}

/** GET /dispatch/stats */
export interface DispatchStats {
    totalToday: number;
    totalDeltaPct: number;
    highPriority: number;
    highInDispatch: number;
    unattended: number;
    avgQueueMinutes: number;
    enRoute: number;
    activeAlerts: number;
    unitsAvailable: number;
}

export type UnitKind = 'PATRULLA' | 'AMBULANCIA' | 'TRANSITO' | 'BOMBEROS';
export type UnitStatus = 'DISPONIBLE' | 'EN_RUTA' | 'EN_SITIO';

export interface FieldUnit extends GeoPoint {
    id: string;
    code: string; // "MÓVIL P-04"
    kind: UnitKind;
    status: UnitStatus;
    alertId?: string;
}

export interface HeatPoint extends GeoPoint {
    weight: number; // 0..1
}

/** GET /dispatch/map */
export interface OperationalMapData {
    units: FieldUnit[];
    heat: HeatPoint[];
    patrolsActive: number;
    quadrantsRange: string; // "1 al 5"
}

export type NotifyEntity = 'CELSIA' | 'BOMBEROS';

/** Mensajes STOMP en /topic/alerts */
export interface AlertEvent {
    type: 'ALERT_CREATED' | 'ALERT_UPDATED';
    alert: Alert;
}
