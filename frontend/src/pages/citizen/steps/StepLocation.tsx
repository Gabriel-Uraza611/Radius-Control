import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, AudioLines, Camera, ClipboardList, Film, LocateFixed, MapPin, Mic, X } from 'lucide-react';
import { reverseGeocode } from '../../../api/alertsApi';
import LocationPickerMap from '../../../components/map/LocationPickerMap';
import { ATTACHMENT_LIMITS, DESCRIPTION_MAX, MAP_CENTER, MAX_MEDIA_SECONDS } from '../../../config';
import { compressImage } from '../../../utils/image';
import type { AttachmentKind, DraftAttachment, GeoPoint } from '../../../types';
import { formatBytes, formatDuration } from '../../../utils/format';
import type { ReportDraft } from '../reportDraft';

interface Props {
    draft: ReportDraft;
    onChange: (patch: Partial<ReportDraft>) => void;
    onBack: () => void;
    onNext: () => void;
}

/** Límites por tipo (deben coincidir con el backend): 2 fotos, 1 video ≤ 60 s, 1 audio ≤ 60 s. */
const MAX_BYTES: Record<AttachmentKind, number> = { IMAGEN: 5 * 1024 * 1024, VIDEO: 30 * 1024 * 1024, AUDIO: 5 * 1024 * 1024 };
const LIMIT_MSG: Record<AttachmentKind, string> = {
    IMAGEN: 'Máximo 2 fotos por reporte.',
    VIDEO: 'Máximo 1 video por reporte.',
    AUDIO: 'Máximo 1 audio por reporte.'
};
/** Radio aproximado (en grados) del área de cobertura de Tuluá. */
const COVERAGE_DEG = 0.25;

const kindOf = (file: File): AttachmentKind =>
    file.type.startsWith('audio') ? 'AUDIO' : file.type.startsWith('video') ? 'VIDEO' : 'IMAGEN';

const readDuration = (url: string, kind: AttachmentKind) =>
    new Promise<number | undefined>((resolve) => {
        const el = document.createElement(kind === 'AUDIO' ? 'audio' : 'video');
        el.preload = 'metadata';
        el.onloadedmetadata = () => resolve(isFinite(el.duration) ? el.duration : undefined);
        el.onerror = () => resolve(undefined);
        el.src = url;
    });

export default function StepLocation({ draft, onChange, onBack, onNext }: Props) {
    const [gpsState, setGpsState] = useState<'idle' | 'loading' | 'error'>('idle');
    const [gpsMsg, setGpsMsg] = useState<string | null>(null);
    const [fileMsg, setFileMsg] = useState<string | null>(null);
    const mediaInput = useRef<HTMLInputElement>(null);
    const audioInput = useRef<HTMLInputElement>(null);
    const askedGps = useRef(false);

    const { location, geo, attachments } = draft;

    const geoSeq = useRef(0);
    const setPoint = useCallback(
        async (p: GeoPoint, source: 'GPS' | 'MAPA', accuracyM?: number) => {
            const seq = ++geoSeq.current;
            onChange({ location: { lat: p.lat, lng: p.lng, source, accuracyM, address: '' } });
            try {
                const g = await reverseGeocode(p);
                if (seq !== geoSeq.current) return; // llegó una selección más reciente
                onChange({ location: { lat: p.lat, lng: p.lng, source, accuracyM, address: g.address }, geo: g });
            } catch {
                /* la dirección es opcional */
            }
        },
        [onChange]
    );

    const useGps = useCallback(() => {
        if (!('geolocation' in navigator)) {
            setGpsState('error');
            setGpsMsg('Este dispositivo no permite obtener la ubicación. Seleccione el punto en el mapa.');
            return;
        }
        setGpsState('loading');
        setGpsMsg(null);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                if (Math.hypot(p.lat - MAP_CENTER[0], p.lng - MAP_CENTER[1]) > COVERAGE_DEG) {
                    setGpsState('error');
                    setGpsMsg('Su ubicación GPS está fuera del área de cobertura de Tuluá. Ajuste el punto moviendo el mapa.');
                    return;
                }
                setGpsState('idle');
                void setPoint(p, 'GPS', pos.coords.accuracy);
            },
            (err) => {
                setGpsState('error');
                setGpsMsg(
                    err.code === err.PERMISSION_DENIED
                        ? 'Permiso de ubicación denegado. Mueva el mapa para marcar el lugar del incidente.'
                        : 'No se pudo obtener el GPS. Mueva el mapa para marcar el lugar del incidente.'
                );
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
        );
    }, [setPoint]);

    // Intenta tomar la ubicación del dispositivo automáticamente al entrar al paso.
    useEffect(() => {
        if (askedGps.current) return;
        askedGps.current = true;
        if (!geo) void setPoint(location, location.source);
        if (location.source !== 'GPS') useGps();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const addFiles = async (list: FileList | null) => {
        if (!list) return;
        setFileMsg(null);
        const counts = { IMAGEN: 0, VIDEO: 0, AUDIO: 0 };
        attachments.forEach((a) => counts[a.kind]++);
        const messages: string[] = [];

        const added: DraftAttachment[] = [];
        for (const original of Array.from(list)) {
            const kind = kindOf(original);
            if (counts[kind] >= ATTACHMENT_LIMITS[kind]) {
                messages.push(LIMIT_MSG[kind]);
                continue;
            }
            // Las fotos se reducen en el dispositivo para que suban rápido
            const file = kind === 'IMAGEN' ? await compressImage(original) : original;
            if (file.size > MAX_BYTES[kind]) {
                messages.push(`"${file.name}" supera ${MAX_BYTES[kind] / 1024 / 1024} MB.`);
                continue;
            }
            const previewUrl = URL.createObjectURL(file);
            const durationSec = kind === 'IMAGEN' ? undefined : await readDuration(previewUrl, kind);
            if (durationSec != null && durationSec > MAX_MEDIA_SECONDS + 0.5) {
                URL.revokeObjectURL(previewUrl);
                messages.push(`El ${kind === 'VIDEO' ? 'video' : 'audio'} debe durar máximo ${MAX_MEDIA_SECONDS} segundos.`);
                continue;
            }
            counts[kind]++;
            added.push({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                name: file.name,
                kind,
                sizeBytes: file.size,
                durationSec,
                file,
                previewUrl
            });
        }
        if (messages.length) setFileMsg([...new Set(messages)].join(' '));
        onChange({ attachments: [...attachments, ...added] });
    };

    const remove = (id: string) => {
        const a = attachments.find((x) => x.id === id);
        if (a?.previewUrl) URL.revokeObjectURL(a.previewUrl);
        onChange({ attachments: attachments.filter((x) => x.id !== id) });
    };

    const hasMedia = attachments.some((a) => a.kind !== 'AUDIO');
    const hasAudio = attachments.some((a) => a.kind === 'AUDIO');
    const descOk = draft.description.trim().length >= 10;

    return (
        <>
            <section className="card">
                <div className="card__row">
                    <h2 className="card__title">
                        <MapPin size={20} /> 2. Ubicación en Tuluá
                    </h2>
                    <span className={`pill ${location.source === 'GPS' ? 'pill--blue' : 'pill--gray'}`}>
                        {location.source === 'GPS' ? 'GPS ACTIVO' : 'SELECCIÓN EN MAPA'}
                    </span>
                </div>

                <LocationPickerMap
                    value={location}
                    landmark={geo?.landmark}
                    sector={geo?.sector}
                    address={geo?.address}
                    accuracyM={location.source === 'GPS' ? location.accuracyM : undefined}
                    onPick={(p) => void setPoint(p, 'MAPA')}
                />
                <p className="hint">Mueva el mapa para ubicar el pin exactamente donde ocurre la situación.</p>

                <button className="btn btn--soft btn--block" onClick={useGps} disabled={gpsState === 'loading'}>
                    <LocateFixed size={18} />
                    {gpsState === 'loading' ? 'Obteniendo ubicación…' : 'Fijar mi ubicación GPS actual'}
                </button>
                {gpsMsg && <p className="hint hint--warn">{gpsMsg}</p>}

                <label className="field">
                    <span className="field__label">
                        Barrio o sector de referencia <i>(opcional)</i>
                    </span>
                    <input
                        className="input"
                        value={draft.reference}
                        maxLength={80}
                        placeholder="Ej: Barrio Céspedes / La Victoria"
                        onChange={(e) => onChange({ reference: e.target.value })}
                    />
                </label>

                <label className="field">
                    <span className="field__label field__label--row">
                        <span>
                            Descripción de la situación <em>*</em>
                        </span>
                        <small>
                            {draft.description.length} / {DESCRIPTION_MAX}
                        </small>
                    </span>
                    <textarea
                        className="input input--area"
                        rows={4}
                        value={draft.description}
                        maxLength={DESCRIPTION_MAX}
                        placeholder="Describa brevemente qué está ocurriendo…"
                        onChange={(e) => onChange({ description: e.target.value })}
                    />
                    <span className="hint">Sea preciso para facilitar el alistamiento de la Defensa Civil o cuadrante.</span>
                </label>

                <div className="field">
                    <span className="field__label">
                        Adjuntar evidencia <i>(recomendado)</i>
                    </span>
                    <span className="hint">Máximo 2 fotos, 1 video y 1 audio de hasta 60 segundos.</span>
                    <div className="attach-btns">
                        <button type="button" className="btn btn--soft" onClick={() => mediaInput.current?.click()}>
                            <Camera size={18} /> {hasMedia ? 'Foto lista' : 'Foto / Video'}
                        </button>
                        <button type="button" className="btn btn--soft" onClick={() => audioInput.current?.click()}>
                            <Mic size={18} /> {hasAudio ? 'Audio listo' : 'Audio'}
                        </button>
                    </div>
                    <input
                        ref={mediaInput}
                        type="file"
                        accept="image/*,video/*"
                        multiple
                        hidden
                        onChange={(e) => {
                            void addFiles(e.target.files);
                            e.target.value = '';
                        }}
                    />
                    <input
                        ref={audioInput}
                        type="file"
                        accept="audio/*"
                        hidden
                        onChange={(e) => {
                            void addFiles(e.target.files);
                            e.target.value = '';
                        }}
                    />
                    {fileMsg && <p className="hint hint--warn">{fileMsg}</p>}

                    <ul className="files">
                        {attachments.map((a) => (
                            <li key={a.id} className="file">
                                <span className={`file__thumb file__thumb--${a.kind.toLowerCase()}`}>
                                    {a.kind === 'IMAGEN' && a.previewUrl ? (
                                        <img src={a.previewUrl} alt="" />
                                    ) : a.kind === 'AUDIO' ? (
                                        <AudioLines size={18} />
                                    ) : (
                                        <Film size={18} />
                                    )}
                                </span>
                                <span className="file__info">
                                    <b>{a.name}</b>
                                    <small>
                                        {a.kind === 'IMAGEN'
                                            ? `${formatBytes(a.sizeBytes)} • Captura en sitio`
                                            : `Duración ${formatDuration(a.durationSec)} • ${formatBytes(a.sizeBytes)}`}
                                    </small>
                                </span>
                                <button className="file__remove" onClick={() => remove(a.id)} aria-label={`Quitar ${a.name}`}>
                                    <X size={14} />
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <div className="btn-row">
                <button className="btn btn--soft btn--lg" onClick={onBack}>
                    <ArrowLeft size={18} /> Atrás
                </button>
                <button className="btn btn--navy btn--lg btn--grow" disabled={!descOk} onClick={onNext}>
                    Revisar Reporte <ClipboardList size={18} />
                </button>
            </div>
            {!descOk && <p className="hint hint--center">Escriba una descripción (mínimo 10 caracteres) para continuar.</p>}
        </>
    );
}
