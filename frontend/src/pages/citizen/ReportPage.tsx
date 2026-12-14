import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createAlert } from '../../api/alertsApi';
import { uploadStore } from '../../uploads/uploadStore';
import CitizenShell from '../../components/citizen/CitizenShell';
import ReportHero from '../../components/citizen/ReportHero';
import { clearDraft, emptyDraft, loadDraft, saveDraft, type ReportDraft } from './reportDraft';
import StepLocation from './steps/StepLocation';
import StepReview from './steps/StepReview';
import StepType from './steps/StepType';

/** Flujo de reporte ciudadano en 3 pasos: Tipo → Ubicación → Confirmar. */
export default function ReportPage() {
    const navigate = useNavigate();
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [draft, setDraft] = useState<ReportDraft>(() => loadDraft() ?? emptyDraft());
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [toast, setToast] = useState<string | null>(null);

    const update = useCallback((patch: Partial<ReportDraft>) => setDraft((d) => ({ ...d, ...patch })), []);

    const go = (s: 1 | 2 | 3) => {
        setStep(s);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 2500);
        return () => clearTimeout(t);
    }, [toast]);

    // Libera las URLs de previsualización al salir.
    useEffect(
        () => () => draft.attachments.forEach((a) => a.previewUrl && URL.revokeObjectURL(a.previewUrl)),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        []
    );

    const submit = async () => {
        if (!draft.type || !draft.urgency) return;
        setSending(true);
        setError(null);
        try {
            // Fase 1 (crítica, < 3 s): solo JSON. La central recibe la alerta en este momento.
            const alert = await createAlert({
                type: draft.type,
                urgency: draft.urgency,
                location: {
                    ...draft.location,
                    address: draft.location.address || draft.geo?.address || '',
                    reference: draft.reference.trim() || undefined
                },
                description: draft.description.trim(),
                clientSentAt: new Date().toISOString()
            });
            // Fase 2: las evidencias suben en paralelo mientras el ciudadano ve la confirmación.
            const files = draft.attachments.flatMap((a) => (a.file ? [{ file: a.file, kind: a.kind, durationSec: a.durationSec }] : []));
            if (files.length) uploadStore.start(alert.id, files);
            clearDraft();
            navigate(`/alerta/${alert.id}`, { state: { alert } });
        } catch (e) {
            setError((e as Error).message || 'No se pudo enviar la alerta. Intenta de nuevo o llama al 123.');
        } finally {
            setSending(false);
        }
    };

    return (
        <CitizenShell subtitle="TULUÁ • REPORTAR INCIDENTE">
            <ReportHero step={step} />
            {step === 1 && <StepType draft={draft} onChange={update} onNext={() => go(2)} />}
            {step === 2 && <StepLocation draft={draft} onChange={update} onBack={() => go(1)} onNext={() => go(3)} />}
            {step === 3 && (
                <StepReview
                    draft={draft}
                    sending={sending}
                    error={error}
                    onSubmit={submit}
                    onEdit={() => go(1)}
                    onSaveDraft={() => setToast(saveDraft(draft) ? 'Borrador guardado en este dispositivo' : 'No se pudo guardar el borrador')}
                />
            )}
            {toast && <div className="toast">{toast}</div>}
        </CitizenShell>
    );
}
