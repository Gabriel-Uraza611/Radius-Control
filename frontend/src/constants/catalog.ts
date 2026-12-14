import {
    Asterisk,
    BriefcaseMedical,
    Car,
    CircleCheck,
    Clock,
    Megaphone,
    ShieldAlert,
    TriangleAlert,
    type LucideIcon
} from 'lucide-react';
import type { AlertStatus, IncidentType, Urgency } from '../types';

export interface IncidentTypeOption {
    id: IncidentType;
    label: string;
    description: string;
    icon: LucideIcon;
}

export const INCIDENT_TYPES: IncidentTypeOption[] = [
    { id: 'INSEGURIDAD', label: 'Inseguridad', description: 'Sospecha, hurto, orden público', icon: ShieldAlert },
    { id: 'EMERGENCIA_MEDICA', label: 'Emergencia médica', description: 'Persona herida, desmayo, trauma', icon: BriefcaseMedical },
    { id: 'ACCIDENTE_VIAL', label: 'Accidente vial', description: 'Choque, volcamiento, peatón afectado', icon: Car },
    { id: 'RIESGO_VIA', label: 'Riesgo en vía', description: 'Cable suelto, hueco severo, árbol caído', icon: TriangleAlert },
    { id: 'OTRO', label: 'Otro evento', description: 'Eventos comunales no tipificados', icon: Megaphone }
];

export const INCIDENT_TYPE_LABEL = Object.fromEntries(INCIDENT_TYPES.map((t) => [t.id, t.label])) as Record<
    IncidentType,
    string
>;

export interface UrgencyOption {
    id: Urgency;
    code: string;
    label: string;
    tag: string;
    description: string;
    icon: LucideIcon;
}

export const URGENCY_LEVELS: UrgencyOption[] = [
    {
        id: 'ALTA',
        code: '[A]',
        label: 'ALTA',
        tag: 'URGENCIA MÁXIMA',
        description: 'Riesgo inminente a la vida o integridad física.',
        icon: Asterisk
    },
    {
        id: 'MEDIA',
        code: '[M]',
        label: 'MEDIA',
        tag: 'PRIORIDAD MEDIA',
        description: 'Requiere pronta intervención de cuadrillas o cuadrante.',
        icon: Clock
    },
    {
        id: 'BAJA',
        code: '[B]',
        label: 'BAJA',
        tag: 'PREVENTIVO',
        description: 'Afectación preventiva, daño menor o novedad comunitaria.',
        icon: CircleCheck
    }
];

export const URGENCY_CODE: Record<Urgency, string> = { ALTA: '[A]', MEDIA: '[M]', BAJA: '[B]' };

export const STATUS_LABEL: Record<AlertStatus, string> = {
    RECIBIDA: 'Recibida',
    EN_REVISION: 'En revisión',
    ATENDIDA: 'Atendida'
};

export const STATUS_ORDER: AlertStatus[] = ['RECIBIDA', 'EN_REVISION', 'ATENDIDA'];

export const SHIFT_WINDOWS = [
    { id: 'ACTUAL', label: 'Turno actual' },
    { id: 'T1', label: 'Turno 1 (06:00 - 14:00)' },
    { id: 'T2', label: 'Turno 2 (14:00 - 22:00)' },
    { id: 'T3', label: 'Turno 3 (22:00 - 06:00)' },
    { id: '24H', label: 'Últimas 24 horas' }
];
