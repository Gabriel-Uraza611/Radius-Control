import { DRAFT_KEY, MAP_CENTER } from '../../config';
import type { AlertLocation, DraftAttachment, IncidentType, ReverseGeocodeResult, Urgency } from '../../types';

export interface ReportDraft {
    type: IncidentType | null;
    urgency: Urgency | null;
    location: AlertLocation;
    geo: ReverseGeocodeResult | null;
    reference: string;
    description: string;
    attachments: DraftAttachment[];
}

export const emptyDraft = (): ReportDraft => ({
    type: null,
    urgency: null,
    location: { lat: MAP_CENTER[0], lng: MAP_CENTER[1], address: '', source: 'MAPA' },
    geo: null,
    reference: '',
    description: '',
    attachments: []
});

/** Guarda el borrador (sin archivos binarios) en el navegador. */
export const saveDraft = (d: ReportDraft) => {
    try {
        const { attachments: _a, ...rest } = d;
        localStorage.setItem(DRAFT_KEY, JSON.stringify(rest));
        return true;
    } catch {
        return false;
    }
};

export const loadDraft = (): ReportDraft | null => {
    try {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (!raw) return null;
        return { ...emptyDraft(), ...JSON.parse(raw), attachments: [] };
    } catch {
        return null;
    }
};

export const clearDraft = () => {
    try {
        localStorage.removeItem(DRAFT_KEY);
    } catch {
        /* noop */
    }
};
