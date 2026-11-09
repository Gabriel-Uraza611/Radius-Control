import { useRef, useState } from 'react';
import { AudioLines, FileText, ImageIcon, MapPin, NotebookPen, Play, Send, UserSquare, Zap } from 'lucide-react';
import { addLogEntry, dispatchUnit, notifyEntity, updateAlertStatus } from '../../api/dispatchApi';
import { STATUS_LABEL, STATUS_ORDER, URGENCY_CODE } from '../../constants/catalog';
import type { Alert, AlertStatus } from '../../types';
import { formatClock, formatCoords } from '../../utils/format';

interface Props {
    alert: Alert | null;
    loading: boolean;
    onUpdated: (a: Alert) => void;
    onToast: (msg: string) => void;
}

/** Columna derecha: expediente táctico del radicado seleccionado. */
export default function AlertDossier({ alert, loading, onUpdated, onToast }: Props) {
    const [busy, setBusy] = useState<string | null>(null);
    const [logOpen, setLogOpen] = useState(false);
    const [note, setNote] = useState('');
    const audioRef = useRef<HTMLAudioElement | null>(null);

    if (!alert) {
        return <section className="panel dossier state">{loading ? 'Cargando expediente…' : 'Seleccione un incidente de la cola.'}</section>;
    }

    const a = alert;
    const run = async (key: string, fn: () => Promise<unknown>) => {
        setBusy(key);
        try {
            await fn();
        } catch (e) {
            onToast((e as Error).message || 'Error en la operación');
        } finally {
            setBusy(null);
        }
    };

    const setStatus = (status: AlertStatus) =>
        run('status', async () => {
            const updated = await updateAlertStatus(a.id, status);
            onUpdated(updated);
            onToast(`${a.id} → ${STATUS_LABEL[status]}`);
        });

    const photo = a.attachments.find((x) => x.kind === 'IMAGEN' || x.kind === 'VIDEO');
    const audio = a.attachments.find((x) => x.kind === 'AUDIO');
    const year = new Date(a.createdAt).getFullYear();

    const playAudio = () => {
        if (!audio?.url) {
            onToast('El audio estará disponible cuando el backend almacene los archivos.');
            return;
        }
        audioRef.current?.pause();
        audioRef.current = new Audio(audio.url);
        void audioRef.current.play();
    };

    return (
        <section className="panel dossier">
            <div className="dossier__top">
                <span className="label">EXPEDIENTE TÁCTICO</span>
                <span className="dossier__code">
                    ID: TL-{year}-{a.id.replace('-', '')}
                </span>
            </div>
            <div className="dossier__title">
                <h3>Radicado {a.id}</h3>
                <span className={`urg-badge urg-badge--${a.urgency.toLowerCase()} urg-badge--lg`}>
                    {URGENCY_CODE[a.urgency]} PRIORIDAD {a.urgency}
                </span>
            </div>

            <div className="dossier__status">
                <span>Estado del Trámite Operativo:</span>
                <em>• OBLIGATORIO</em>
            </div>
            <div className="segmented" role="radiogroup">
                {STATUS_ORDER.map((s) => (
                    <button
                        key={s}
                        role="radio"
                        aria-checked={a.status === s}
                        className={a.status === s ? 'is-active' : ''}
                        disabled={busy === 'status'}
                        onClick={() => a.status !== s && setStatus(s)}
                    >
                        {STATUS_LABEL[s]}
                    </button>
                ))}
            </div>

            <div className="dossier__info">
                <div className="d-row">
                    <UserSquare size={16} />
                    <div>
                        <span className="label">INFORMANTE</span>
                        <b>{a.reporter.anonymous ? 'Reporte Ciudadano Anónimo' : 'Reporte Ciudadano Identificado'}</b>
                        <small>
                            Identificador dispositivo: {a.reporter.deviceId}
                            {a.reporter.gpsValidated
                                ? ` (GPS Validado${a.reporter.accuracyM ? ` con precisión ${Math.round(a.reporter.accuracyM)}m` : ''})`
                                : ' (Ubicación marcada en mapa)'}
                        </small>
                    </div>
                </div>
                <div className="d-row">
                    <MapPin size={16} />
                    <div>
                        <span className="label">DIRECCIÓN Y CUADRANTE</span>
                        <b>{a.location.address}</b>
                        <small className="strong">
                            Cuadrante {a.quadrant.number} (Jurisdicción {a.quadrant.station})
                        </small>
                        <code>{formatCoords(a.location.lat, a.location.lng)}</code>
                    </div>
                </div>
                <div className="d-row">
                    <FileText size={16} />
                    <div>
                        <span className="label">DESCRIPCIÓN EN CENTRAL</span>
                        <p className="quote">“{a.description}”</p>
                    </div>
                </div>
            </div>

            <span className="label">EVIDENCIAS ADJUNTAS AL RADICADO</span>
            {a.attachments.length === 0 ? (
                <p className="hint">El ciudadano no adjuntó evidencias.</p>
            ) : (
                <div className="evidence">
                    {photo && (
                        <div className="evidence__photo">
                            {photo.url ? <img src={photo.url} alt={photo.name} /> : <ImageIcon size={28} />}
                            <span>{photo.name}</span>
                        </div>
                    )}
                    {audio && (
                        <div className="evidence__audio">
                            <div className="evidence__audio-top">
                                <span className="evidence__mic">
                                    <AudioLines size={14} />
                                </span>
                                <small>
                                    Audio
                                    <br />
                                    {Math.round(audio.durationSec ?? 0)}s
                                </small>
                                <code>{formatClock(audio.durationSec)}</code>
                            </div>
                            <div className="wave">
                                {[6, 12, 18, 10, 16, 8, 14, 20, 9, 13].map((h, i) => (
                                    <i key={i} style={{ height: h }} />
                                ))}
                            </div>
                            <button onClick={playAudio}>
                                <Play size={12} fill="currentColor" /> Reproducir Reporte
                            </button>
                        </div>
                    )}
                </div>
            )}

            <div className="dossier__actions">
                <button
                    className="btn btn--navy btn--block"
                    disabled={!!busy || a.status === 'ATENDIDA'}
                    onClick={() =>
                        run('dispatch', async () => {
                            const updated = await dispatchUnit(a.id);
                            onUpdated(updated);
                            onToast(`Unidad de Cuadrante ${a.quadrant.number} despachada a ${a.id}`);
                        })
                    }
                >
                    <Send size={16} /> {busy === 'dispatch' ? 'Despachando…' : `Despachar Unidad de Cuadrante ${a.quadrant.number}`}
                </button>
                <button
                    className="btn btn--soft btn--block"
                    disabled={!!busy}
                    onClick={() =>
                        run('notify', async () => {
                            const entity = a.type === 'RIESGO_VIA' ? 'CELSIA' : 'BOMBEROS';
                            const r = await notifyEntity(a.id, entity);
                            onToast(r.message);
                        })
                    }
                >
                    <Zap size={16} /> Notificar Celsia Energía / Bomberos Tuluá
                </button>
                {!logOpen ? (
                    <button className="btn btn--ghost btn--block" onClick={() => setLogOpen(true)}>
                        <NotebookPen size={16} /> Registrar Novedad en Bitácora Central
                    </button>
                ) : (
                    <form
                        className="log-form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!note.trim()) return;
                            void run('log', async () => {
                                const r = await addLogEntry(a.id, note.trim());
                                onToast(r.message);
                                setNote('');
                                setLogOpen(false);
                            });
                        }}
                    >
                        <textarea className="input" rows={2} autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="Novedad para la bitácora…" />
                        <div className="btn-row">
                            <button type="button" className="btn btn--ghost btn--grow" onClick={() => setLogOpen(false)}>
                                Cancelar
                            </button>
                            <button className="btn btn--navy btn--grow" disabled={busy === 'log' || !note.trim()}>
                                Guardar
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </section>
    );
}
