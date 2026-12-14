/*
 * Cola de subida de evidencias (fase 2 del envío).
 * La alerta ya se creó y notificó a la central; aquí los archivos suben en paralelo,
 * aunque el ciudadano ya esté viendo la pantalla de confirmación.
 */
import { useEffect, useState } from 'react';
import { uploadAttachment } from '../api/alertsApi';
import type { AttachmentKind } from '../types';

export type UploadState = 'uploading' | 'done' | 'error';

export interface UploadItem {
    key: string;
    alertId: string;
    name: string;
    kind: AttachmentKind;
    state: UploadState;
    error?: string;
    file: File;
    durationSec?: number;
}

let items: UploadItem[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const setItem = (key: string, patch: Partial<UploadItem>) => {
    items = items.map((i) => (i.key === key ? { ...i, ...patch } : i));
    emit();
};

const run = (item: UploadItem) => {
    setItem(item.key, { state: 'uploading', error: undefined });
    uploadAttachment(item.alertId, item.file, item.durationSec)
        .then(() => setItem(item.key, { state: 'done' }))
        .catch((e: Error) => setItem(item.key, { state: 'error', error: e.message }));
};

export const uploadStore = {
    start(alertId: string, files: { file: File; kind: AttachmentKind; durationSec?: number }[]) {
        const added = files.map((f, i) => ({
            key: `${alertId}-${Date.now()}-${i}`,
            alertId,
            name: f.file.name,
            kind: f.kind,
            state: 'uploading' as const,
            file: f.file,
            durationSec: f.durationSec
        }));
        items = [...items.filter((i) => i.alertId !== alertId), ...added];
        emit();
        added.forEach(run);
    },
    retry(key: string) {
        const item = items.find((i) => i.key === key);
        if (item) run(item);
    },
    forAlert(alertId: string) {
        return items.filter((i) => i.alertId === alertId);
    },
    subscribe(l: () => void) {
        listeners.add(l);
        return () => {
            listeners.delete(l);
        };
    }
};

export function useUploads(alertId: string) {
    const [list, setList] = useState(() => uploadStore.forAlert(alertId));
    useEffect(() => {
        setList(uploadStore.forAlert(alertId));
        return uploadStore.subscribe(() => setList(uploadStore.forAlert(alertId)));
    }, [alertId]);
    return list;
}
