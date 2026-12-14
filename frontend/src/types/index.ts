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

/**
 * POST /alerts  (solo JSON, para cumplir los < 3 s).
 * Los archivos se suben después, uno por uno: POST /alerts/{id}/attachments (multipart).
 */
export interface CreateAlertRequest {
    type: IncidentType;
    urgency: Urgency;
    location: AlertLocation;
    description: string;
    clientSentAt?: string; // ISO: permite medir el tiempo de notificación
}

/** Ciudadano que reportó (visible para el operador). */
export interface Reporter {
    fullName: string;
    phone?: string;
    documentMasked?: string; // "******4567"
    gpsValidated: boolean;
    accuracyM?: number;
}

/** Otros radicados agrupados en el mismo incidente (misma cuadra, mismo tipo). */
export interface LinkedAlert {
    id: string;
    fullName: string;
    phone?: string;
    createdAt: string;
    urgency: Urgency;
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
    assignment?: string; // "GPS Validado", "Unidad Cuadrante 4 despachada"
    incidentId: number; // incidente que agrupa los reportes del mismo hecho
    reportCount: number; // cuántos radicados tiene el incidente
    linkedAlerts: LinkedAlert[]; // radicados del incidente (incluye este)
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

// ---------------------------------------------------------------------------
// Autenticación
// ---------------------------------------------------------------------------
export type Role = 'CITIZEN' | 'OPERATOR';

export interface User {
    id: string;
    role: Role;
    fullName: string;
    email: string;
    phone?: string;
    documentNumber?: string;
    emailVerified: boolean;
}

/** POST /auth/login, /auth/register, /auth/verify-email */
export interface AuthResponse {
    token: string;
    user: User;
}

export interface RegisterRequest {
    fullName: string;
    documentNumber: string;
    email: string;
    phone: string;
    password: string;
    acceptsDataPolicy: boolean;
}

// ---------------------------------------------------------------------------
// Administración de cuadrantes (operador)
// ---------------------------------------------------------------------------
/** GET /quadrants/geometry · polygon = vértices [lat, lng] del borde, sin repetir el primero. */
export interface QuadrantDetail {
    id: string;
    number: number;
    name: string;
    zone: string;
    station: string;
    etaMinMinutes: number;
    etaMaxMinutes: number;
    official: boolean; // false = aproximado (dibujado por el equipo)
    polygon: [number, number][];
    updatedAt?: string;
    updatedBy?: string;
}

/** PUT /quadrants/{id} */
export type QuadrantUpdate = Omit<QuadrantDetail, 'id' | 'number' | 'updatedAt' | 'updatedBy'>;

export interface QuadrantUpdateResult {
    quadrant: QuadrantDetail;
    warnings: string[]; // solapes con otros cuadrantes (no bloquean)
}
