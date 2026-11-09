import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createAlert } from '../../api/alertsApi';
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
            const alert = await createAlert(
                {
                    type: draft.type,
                    urgency: draft.urgency,
                    location: { ...draft.location, reference: draft.reference || undefined },
                    description: draft.description.trim(),
                    attachments: draft.attachments.map(({ id, name, kind, sizeBytes, durationSec }) => ({
                        id,
                        name,
                        kind,
                        sizeBytes,
                        durationSec
                    }))
                },
                draft.attachments.flatMap((a) => (a.file ? [a.file] : []))
            );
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
