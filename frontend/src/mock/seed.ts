/*
 * DATOS ESTÁTICOS de demostración. Solo se usan cuando USE_MOCK = true.
 */
import type { Alert, FieldUnit, HeatPoint, Quadrant, ReverseGeocodeResult } from '../types';

export const QUADRANTS: Quadrant[] = [
    { id: 'C1', number: 1, name: 'Norte', zone: 'Zona Norte - La Victoria', station: 'Estación Norte Tuluá' },
    { id: 'C2', number: 2, name: 'Occidente', zone: 'Zona Occidente - Sajonia', station: 'Estación Occidente Tuluá' },
    { id: 'C3', number: 3, name: 'Oriente', zone: 'Zona Oriente - Céspedes', station: 'Estación Oriente Tuluá' },
    { id: 'C4', number: 4, name: 'Centro (Zona Comercial)', zone: 'Zona Centro - Río Tuluá', station: 'Estación Central Tuluá' },
    { id: 'C5', number: 5, name: 'Sur', zone: 'Zona Sur - Maracaibo', station: 'Estación Sur Tuluá' }
];

const q = (id: string) => QUADRANTS.find((x) => x.id === id)!;

/** Puntos de referencia usados por la geocodificación inversa simulada. */
export const PLACES: (ReverseGeocodeResult & { lat: number; lng: number })[] = [
    {
        lat: 4.0847,
        lng: -76.1954,
        address: 'Cra. 26 con Cll. 27, Centro, Tuluá',
        landmark: 'Parque Céspedes / Río Tuluá',
        sector: 'Sector Centro',
        neighborhood: 'Barrio Centro',
        quadrant: q('C4')
    },
    {
        lat: 4.0889,
        lng: -76.1985,
        address: 'Cll. 30 con Cra. 23, Tuluá',
        landmark: 'Parque Boyacá',
        sector: 'Sector Centro',
        neighborhood: 'Barrio Centro',
        quadrant: q('C4')
    },
    {
        lat: 4.0962,
        lng: -76.1968,
        address: 'Cll. 40 con Cra. 24, La Victoria, Tuluá',
        landmark: 'Coliseo La Victoria',
        sector: 'Sector Norte',
        neighborhood: 'Barrio La Victoria',
        quadrant: q('C1')
    },
    {
        lat: 4.0846,
        lng: -76.2066,
        address: 'Calle 25 con Cra 40, Sajonia, Tuluá',
        landmark: 'Glorieta Sajonia',
        sector: 'Sector Occidente',
        neighborhood: 'Barrio Sajonia',
        quadrant: q('C2')
    },
    {
        lat: 4.0808,
        lng: -76.1876,
        address: 'Cra. 30 # 22-15, Céspedes, Tuluá',
        landmark: 'Iglesia Céspedes',
        sector: 'Sector Oriente',
        neighborhood: 'Barrio Céspedes',
        quadrant: q('C3')
    },
    {
        lat: 4.0716,
        lng: -76.1975,
        address: 'Cll. 14 con Cra. 26, Maracaibo, Tuluá',
        landmark: 'Bosques de Maracaibo',
        sector: 'Sector Sur',
        neighborhood: 'Barrio Maracaibo',
        quadrant: q('C5')
    }
];

const minutesAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();

export const seedAlerts = (): Omit<Alert, 'incidentId' | 'reportCount' | 'linkedAlerts'>[] => [
    {
        id: 'RC-105',
        title: 'Inseguridad / Riesgo vial',
        type: 'RIESGO_VIA',
        urgency: 'ALTA',
        status: 'RECIBIDA',
        createdAt: minutesAgo(3),
        location: {
            lat: 4.0847,
            lng: -76.1954,
            address: 'Carrera 26 # 27-14, Barrio Centro, Tuluá',
            neighborhood: 'Centro (C4)',
            source: 'GPS',
            accuracyM: 4
        },
        quadrant: q('C4'),
        description:
            'Presencia de cableado primario caído con chisporroteo activo en la acera peatonal frente a la tienda comunal. Alto flujo de transeúntes y riesgo inminente de descarga eléctrica.',
        attachments: [
            { id: 'att-1', name: 'FOTO-01.JPG', kind: 'IMAGEN', sizeBytes: 1468006 },
            { id: 'att-2', name: 'Audio_01.m4a', kind: 'AUDIO', sizeBytes: 210000, durationSec: 18 }
        ],
        reporter: { fullName: 'Laura Gómez Ríos', phone: '3001234567', documentMasked: '******4567', gpsValidated: true, accuracyM: 4 },
        etaMinutes: { min: 8, max: 12 },
        assignment: 'GPS Validado'
    },
    {
        id: 'RC-104',
        title: 'Accidente vehicular múltiple',
        type: 'ACCIDENTE_VIAL',
        urgency: 'ALTA',
        status: 'EN_REVISION',
        createdAt: minutesAgo(12),
        location: {
            lat: 4.0868,
            lng: -76.2032,
            address: 'Calle 25 con Cra 40',
            neighborhood: '(C2)',
            source: 'MAPA'
        },
        quadrant: q('C2'),
        description: 'Choque entre dos automóviles y una motocicleta. Un motociclista en el piso, tráfico detenido.',
        attachments: [{ id: 'att-3', name: 'Choque.jpg', kind: 'IMAGEN', sizeBytes: 980000 }],
        reporter: { fullName: 'Carolina Restrepo Díaz', phone: '3023456789', documentMasked: '******6789', gpsValidated: false },
        etaMinutes: { min: 6, max: 10 },
        assignment: 'Unidad Tránsito solicitada'
    },
    {
        id: 'RC-103',
        title: 'Emergencia médica prehospitalaria',
        type: 'EMERGENCIA_MEDICA',
        urgency: 'MEDIA',
        status: 'EN_REVISION',
        createdAt: minutesAgo(24),
        location: {
            lat: 4.0893,
            lng: -76.1893,
            address: 'Cra. 30 # 22-15',
            neighborhood: 'Barrio Céspedes (C3)',
            source: 'GPS',
            accuracyM: 6
        },
        quadrant: q('C3'),
        description: 'Adulto mayor con desmayo en la vía pública, consciente pero desorientado.',
        attachments: [],
        reporter: { fullName: 'Julián Andrés Vélez', phone: '3104567890', documentMasked: '****1234', gpsValidated: true, accuracyM: 6 },
        etaMinutes: { min: 5, max: 9 },
        assignment: 'Ambulancia AM-02 asignada'
    },
    {
        id: 'RC-102',
        title: 'Árbol caído sobre andén',
        type: 'RIESGO_VIA',
        urgency: 'BAJA',
        status: 'RECIBIDA',
        createdAt: minutesAgo(45),
        location: {
            lat: 4.0779,
            lng: -76.2010,
            address: 'Cll. 18 con Cra. 30',
            neighborhood: 'Barrio Maracaibo (C5)',
            source: 'MAPA'
        },
        quadrant: q('C5'),
        description: 'Rama grande caída bloqueando parcialmente el andén. Sin heridos.',
        attachments: [{ id: 'att-4', name: 'Arbol.jpg', kind: 'IMAGEN', sizeBytes: 1210000 }],
        reporter: { fullName: 'María Fernanda Ocampo', phone: '3155678901', documentMasked: '******7890', gpsValidated: false },
        etaMinutes: { min: 20, max: 30 },
        assignment: 'Pendiente cuadrilla'
    },
    {
        id: 'RC-101',
        title: 'Riña en establecimiento',
        type: 'INSEGURIDAD',
        urgency: 'MEDIA',
        status: 'RECIBIDA',
        createdAt: minutesAgo(58),
        location: {
            lat: 4.0935,
            lng: -76.1940,
            address: 'Cll. 36 con Cra. 25',
            neighborhood: 'Barrio La Victoria (C1)',
            source: 'GPS',
            accuracyM: 10
        },
        quadrant: q('C1'),
        description: 'Riña entre varias personas en la entrada de un establecimiento nocturno.',
        attachments: [],
        reporter: { fullName: 'Andrés Felipe Mejía', phone: '3012345678', documentMasked: '******5678', gpsValidated: true, accuracyM: 10 },
        etaMinutes: { min: 7, max: 12 },
        assignment: 'Patrulla en camino'
    },
    {
        id: 'RC-100',
        title: 'Semáforo fuera de servicio',
        type: 'OTRO',
        urgency: 'BAJA',
        status: 'ATENDIDA',
        createdAt: minutesAgo(140),
        location: {
            lat: 4.0858,
            lng: -76.1978,
            address: 'Cra. 24 con Cll. 28',
            neighborhood: 'Centro (C4)',
            source: 'MAPA'
        },
        quadrant: q('C4'),
        description: 'Semáforo intermitente en el cruce.',
        attachments: [],
        reporter: { fullName: 'Julián Andrés Vélez', phone: '3104567890', documentMasked: '****1234', gpsValidated: false },
        etaMinutes: { min: 15, max: 25 },
        assignment: 'Cerrado por Tránsito'
    }
];

export const seedUnits = (): FieldUnit[] => [
    { id: 'u-p04', code: 'MÓVIL P-04', kind: 'PATRULLA', status: 'EN_RUTA', lat: 4.0828, lng: -76.1976, alertId: 'RC-105' },
    { id: 'u-am02', code: 'AMB-02', kind: 'AMBULANCIA', status: 'EN_SITIO', lat: 4.0880, lng: -76.1915, alertId: 'RC-103' },
    { id: 'u-p07', code: 'MÓVIL P-07', kind: 'PATRULLA', status: 'DISPONIBLE', lat: 4.0950, lng: -76.2000 },
    { id: 'u-t02', code: 'TRÁNSITO T-02', kind: 'TRANSITO', status: 'EN_RUTA', lat: 4.0858, lng: -76.2050, alertId: 'RC-104' }
];

export const BASE_HEAT: HeatPoint[] = [
    { lat: 4.0850, lng: -76.1960, weight: 1 },
    { lat: 4.0870, lng: -76.1995, weight: 0.8 },
    { lat: 4.0830, lng: -76.1935, weight: 0.6 },
    { lat: 4.0895, lng: -76.1905, weight: 0.5 },
    { lat: 4.0800, lng: -76.2010, weight: 0.4 }
];

/** Valores base del día (antes de las alertas de la sesión). */
export const BASE_STATS = {
    totalBeforeSeed: 36,
    totalDeltaPct: 8,
    unitsAvailable: 18,
    avgQueueMinutes: 4.2
};
