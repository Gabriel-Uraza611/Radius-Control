import { useRef, useState } from 'react';
import { AudioLines, FileText, ImageIcon, Layers, MapPin, NotebookPen, Phone, Play, Send, Split, UserSquare, Zap } from 'lucide-react';
import { addLogEntry, dispatchUnit, notifyEntity, unlinkAlert, updateAlertStatus } from '../../api/dispatchApi';
import { STATUS_LABEL, STATUS_ORDER, URGENCY_CODE } from '../../constants/catalog';
import type { Alert, AlertStatus } from '../../types';
import { formatClock, formatCoords, timeAgoShort } from '../../utils/format';

interface Props {
    alert: Alert | null;
    loading: boolean;
    onUpdated: (a: Alert) => void;
    onToast: (msg: string) => void;
    /** Recargar cola/estadísticas tras separar un reporte */
    onChanged: () => void;
}

/** Columna derecha: expediente táctico del radicado seleccionado. */
export default function AlertDossier({ alert, loading, onUpdated, onToast, onChanged }: Props) {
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

    // El estado solo avanza: RECIBIDA → EN_REVISION → ATENDIDA
    const nextStatus = STATUS_ORDER[STATUS_ORDER.indexOf(a.status) + 1] as AlertStatus | undefined;

    const unlink = (radicado: string) =>
        run('unlink', async () => {
            await unlinkAlert(radicado);
            onToast(`${radicado} separado: ahora es un incidente independiente`);
            onChanged();
        });

    const visuals = a.attachments.filter((x) => x.kind === 'IMAGEN' || x.kind === 'VIDEO');
    const audio = a.attachments.find((x) => x.kind === 'AUDIO');
    const year = new Date(a.createdAt).getFullYear();

    const playAudio = () => {
        if (!audio?.url) {
            onToast('Audio no disponible en modo de datos estáticos.');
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
                        className={a.status === s ? 'is-active' : s === nextStatus ? 'is-next' : ''}
                        disabled={busy === 'status' || (a.status !== s && s !== nextStatus)}
                        title={s === nextStatus ? `Pasar a ${STATUS_LABEL[s]}` : a.status === s ? 'Estado actual' : 'El estado solo avanza un paso a la vez'}
                        onClick={() => s === nextStatus && setStatus(s)}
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
                        <b>{a.reporter.fullName}</b>
                        {a.reporter.phone && (
                            <a className="d-phone" href={`tel:${a.reporter.phone}`}>
                                <Phone size={12} /> {a.reporter.phone}
                            </a>
                        )}
                        <small>
                            C.C. {a.reporter.documentMasked ?? '—'}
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

            {a.reportCount > 1 && (
                <div className="linked">
                    <span className="label">
                        <Layers size={12} /> {a.reportCount} REPORTES DEL MISMO HECHO (MISMA CUADRA)
                    </span>
                    {a.linkedAlerts.map((l) => (
                        <div key={l.id} className="linked__item">
                            <div>
                                <b>{l.id}</b> · {l.fullName}
                                <small>
                                    {l.phone ? `${l.phone} · ` : ''}hace {timeAgoShort(l.createdAt)} · {URGENCY_CODE[l.urgency]}
                                </small>
                            </div>
                            <button className="btn btn--ghost btn--xs" disabled={!!busy} onClick={() => unlink(l.id)} title="Separar: no corresponde al mismo hecho">
                                <Split size={13} /> Separar
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <span className="label">EVIDENCIAS ADJUNTAS AL RADICADO</span>
            {a.attachments.length === 0 ? (
                <p className="hint">El ciudadano no adjuntó evidencias.</p>
            ) : (
                <div className="evidence">
                    {visuals.map((v) => (
                        <a key={v.id} className="evidence__photo" href={v.url} target="_blank" rel="noreferrer" title="Abrir en tamaño completo">
                            {!v.url ? (
                                <ImageIcon size={28} />
                            ) : v.kind === 'VIDEO' ? (
                                <video src={v.url} muted preload="metadata" />
                            ) : (
                                <img src={v.url} alt={v.name} />
                            )}
                            <span>{v.name}</span>
                        </a>
                    ))}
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
