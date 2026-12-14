import { Bookmark, ClipboardCheck, FileText, MapPin, Paperclip, Pencil, Siren, TriangleAlert } from 'lucide-react';
import { INCIDENT_TYPE_LABEL, URGENCY_CODE } from '../../../constants/catalog';
import { formatDuration } from '../../../utils/format';
import type { ReportDraft } from '../reportDraft';

interface Props {
    draft: ReportDraft;
    sending: boolean;
    error: string | null;
    onSubmit: () => void;
    onEdit: () => void;
    onSaveDraft: () => void;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function StepReview({ draft, sending, error, onSubmit, onEdit, onSaveDraft }: Props) {
    const { type, urgency, location, geo, reference, description, attachments } = draft;
    const photos = attachments.filter((a) => a.kind === 'IMAGEN').length;
    const videos = attachments.filter((a) => a.kind === 'VIDEO').length;
    const audios = attachments.filter((a) => a.kind === 'AUDIO');
    const audioSec = audios.reduce((s, a) => s + (a.durationSec ?? 0), 0);

    const address = location.address || geo?.address || `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`;

    return (
        <>
            <section className="card">
                <div className="card__row">
                    <h2 className="card__title">
                        <ClipboardCheck size={20} /> 3. Revisión y Confirmación
                    </h2>
                    <span className="pill pill--amber">VERIFICACIÓN</span>
                </div>
                <p className="card__lead">Compruebe la exactitud de los datos antes de emitir la alerta al sistema municipal:</p>

                <div className="review">
                    <div className="review__type">
                        <div>
                            <small>Tipo de Incidente</small>
                            <b>{type ? INCIDENT_TYPE_LABEL[type] : '—'}</b>
                        </div>
                        {urgency && (
                            <span className={`urg-badge urg-badge--${urgency.toLowerCase()}`}>
                                {URGENCY_CODE[urgency]} {urgency}
                            </span>
                        )}
                    </div>

                    <div className="review__item">
                        <MapPin size={16} />
                        <div>
                            <small>Punto de Referencia</small>
                            <b>
                                {address}
                                {reference ? ` - ${reference}` : ''}
                            </b>
                            {geo && (
                                <span className="review__sub">
                                    Cuadrante {geo.quadrant.number} • Distrito {geo.quadrant.station.replace('Estación ', '')}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="review__item">
                        <FileText size={16} />
                        <div>
                            <small>Hecho Manifestado</small>
                            <p>{description}</p>
                        </div>
                    </div>

                    <div className="review__chips">
                        <Paperclip size={16} />
                        {attachments.length === 0 && <span className="chip">Sin evidencias</span>}
                        {photos > 0 && <span className="chip">{plural(photos, 'Fotografía', 'Fotografías')}</span>}
                        {videos > 0 && <span className="chip">{plural(videos, 'Video', 'Videos')}</span>}
                        {audios.length > 0 && (
                            <span className="chip">
                                {plural(audios.length, 'Audio', 'Audios')} ({formatDuration(audioSec)})
                            </span>
                        )}
                    </div>
                </div>

                <div className="notice notice--red">
                    <TriangleAlert size={16} />
                    <span>
                        Las alertas falsas entorpecen la labor ciudadana y de organismos de socorro. Asegúrese de que la información
                        sea verídica.
                    </span>
                </div>
            </section>

            {error && <div className="notice notice--red notice--solid">{error}</div>}

            <button className="btn btn--red btn--block btn--xl" onClick={onSubmit} disabled={sending}>
                <Siren size={22} /> {sending ? 'ENVIANDO ALERTA…' : 'ENVIAR ALERTA DE EMERGENCIA'}
            </button>
            <div className="btn-row">
                <button className="btn btn--soft btn--grow" onClick={onEdit} disabled={sending}>
                    <Pencil size={16} /> Editar Datos
                </button>
                <button className="btn btn--ghost btn--grow" onClick={onSaveDraft} disabled={sending}>
                    <Bookmark size={16} /> Guardar Borrador
                </button>
            </div>
        </>
    );
}
