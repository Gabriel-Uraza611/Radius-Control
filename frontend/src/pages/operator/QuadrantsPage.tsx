import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Polygon, TileLayer, Tooltip, useMapEvents } from 'react-leaflet';
import { BadgeCheck, CircleDashed, MousePointerClick, RotateCcw, Save, Undo2 } from 'lucide-react';
import { getDispatchStats, getQuadrantGeometry, updateQuadrant } from '../../api/dispatchApi';
import { MAP_CENTER, TILE_URL } from '../../config';
import { useAsync } from '../../hooks/useAsync';
import type { QuadrantDetail } from '../../types';
import { formatDateLong } from '../../utils/format';
import { readError } from '../auth/fields';
import { OperatorHeader, OperatorSidebar } from './OperatorChrome';

const COLORS = ['#1e4fa8', '#b45309', '#0f766e', '#b3141b', '#6d28d9'];

type Point = [number, number];

/** Una coordenada por línea («lat, lng») o el GeoJSON oficial (Polygon, MultiPolygon, Feature o FeatureCollection). */
export function parseCoordinates(text: string): { points: Point[]; error?: string } {
    const raw = text.trim();
    if (!raw) return { points: [], error: 'Escriba al menos 3 coordenadas' };
    let points: Point[] = [];
    if (raw.startsWith('{')) {
        try {
            let g = JSON.parse(raw);
            if (g.type === 'FeatureCollection') g = g.features?.[0];
            if (g?.type === 'Feature') g = g.geometry;
            const ring = g?.type === 'Polygon' ? g.coordinates?.[0] : g?.type === 'MultiPolygon' ? g.coordinates?.[0]?.[0] : null;
            if (!Array.isArray(ring)) return { points: [], error: 'El GeoJSON debe tener un Polygon o MultiPolygon' };
            points = ring.map((c: number[]) => [Number(c[1]), Number(c[0])] as Point); // GeoJSON usa [lng, lat]
        } catch {
            return { points: [], error: 'El GeoJSON no se pudo leer' };
        }
    } else {
        const lines = raw.split(/\n|;/).map((l) => l.trim()).filter(Boolean);
        for (const [i, line] of lines.entries()) {
            const nums = line.match(/-?\d+(?:\.\d+)?/g);
            if (!nums || nums.length < 2) return { points: [], error: `La línea ${i + 1} no tiene latitud y longitud` };
            points.push([Number(nums[0]), Number(nums[1])]);
        }
    }
    if (points.length > 1 && points[0][0] === points[points.length - 1][0] && points[0][1] === points[points.length - 1][1]) points.pop();
    if (points.length < 3) return { points, error: 'Un cuadrante necesita al menos 3 vértices' };
    if (points.some(([lat, lng]) => Math.abs(lat - MAP_CENTER[0]) > 0.3 || Math.abs(lng - MAP_CENTER[1]) > 0.3)) {
        return { points, error: 'Hay coordenadas fuera de Tuluá: revise que estén en orden latitud, longitud' };
    }
    return { points };
}

const toText = (points: Point[]) => points.map(([lat, lng]) => `${lat.toFixed(6)}, ${lng.toFixed(6)}`).join('\n');

function ClickToAdd({ active, onAdd }: { active: boolean; onAdd: (p: Point) => void }) {
    useMapEvents({ click: (e) => active && onAdd([e.latlng.lat, e.latlng.lng]) });
    return null;
}

interface Form {
    name: string;
    zone: string;
    station: string;
    etaMinMinutes: number;
    etaMaxMinutes: number;
    official: boolean;
    coords: string;
}

const formOf = (q: QuadrantDetail): Form => ({
    name: q.name,
    zone: q.zone,
    station: q.station,
    etaMinMinutes: q.etaMinMinutes,
    etaMaxMinutes: q.etaMaxMinutes,
    official: q.official,
    coords: toText(q.polygon)
});

/** Administración de cuadrantes: ver los polígonos y reemplazar sus coordenadas por las oficiales. */
export default function QuadrantsPage() {
    const quadrants = useAsync(getQuadrantGeometry, []);
    const stats = useAsync(() => getDispatchStats({ quadrantId: 'ALL', window: 'ACTUAL' }), []);
    const [selectedId, setSelectedId] = useState<string>('C4');
    const [form, setForm] = useState<Form | null>(null);
    const [clickMode, setClickMode] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string; warnings?: string[] } | null>(null);

    const list = quadrants.data ?? [];
    const selected = list.find((q) => q.id === selectedId) ?? null;

    // Al cambiar de cuadrante: limpiar mensaje y modo clic
    useEffect(() => {
        setMessage(null);
        setClickMode(false);
    }, [selectedId]);

    // Al cambiar de cuadrante o al recibir datos nuevos (p. ej. tras guardar): recargar el formulario
    useEffect(() => {
        if (selected) setForm(formOf(selected));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedId, quadrants.data]);

    const parsed = useMemo(() => (form ? parseCoordinates(form.coords) : { points: [] as Point[] }), [form]);

    const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
    const addPoint = (p: Point) => set('coords', `${form?.coords.trim() ? form.coords.trim() + '\n' : ''}${p[0].toFixed(6)}, ${p[1].toFixed(6)}`);
    const removeLast = () => set('coords', (form?.coords ?? '').trim().split('\n').slice(0, -1).join('\n'));

    const save = async () => {
        if (!form || !selected || parsed.error) return;
        setSaving(true);
        setMessage(null);
        try {
            const res = await updateQuadrant(selected.id, {
                name: form.name.trim(),
                zone: form.zone.trim(),
                station: form.station.trim(),
                etaMinMinutes: Number(form.etaMinMinutes),
                etaMaxMinutes: Number(form.etaMaxMinutes),
                official: form.official,
                polygon: parsed.points
            });
            quadrants.setData((l) => (l ? l.map((q) => (q.id === res.quadrant.id ? res.quadrant : q)) : l));
            setClickMode(false);
            setMessage({
                kind: 'ok',
                text: `Cuadrante ${res.quadrant.number} guardado. Las alertas nuevas ya se asignan con esta forma.`,
                warnings: res.warnings
            });
        } catch (e) {
            setMessage({ kind: 'error', text: readError(e).message });
        } finally {
            setSaving(false);
        }
    };

    const officialCount = list.filter((q) => q.official).length;

    return (
        <div className="op">
            <OperatorHeader activeAlerts={stats.data?.activeAlerts} />
            <div className="op__body">
                <OperatorSidebar activeAlerts={stats.data?.activeAlerts} />
                <main className="op__main">
                    <div className="qd-head">
                        <div>
                            <h2>Cuadrantes policiales</h2>
                            <p>
                                Cada alerta se asigna al cuadrante que contiene su ubicación. Los cuadrantes <b>aproximados</b> los dibujó el
                                equipo; cuando la Policía entregue los límites oficiales, pegue aquí sus coordenadas.
                            </p>
                        </div>
                        <span className={`qd-counter${officialCount === list.length && list.length ? ' is-done' : ''}`}>
                            {officialCount} de {list.length} oficiales
                        </span>
                    </div>

                    <div className="qd-grid">
                        <section className="panel qd-list">
                            {quadrants.loading && !list.length && <p className="state">Cargando cuadrantes…</p>}
                            {quadrants.error && <p className="state state--error">{quadrants.error}</p>}
                            {list.map((q, i) => (
                                <button key={q.id} className={`qd-item${q.id === selectedId ? ' is-selected' : ''}`} onClick={() => setSelectedId(q.id)}>
                                    <span className="qd-item__swatch" style={{ background: COLORS[i % COLORS.length] }} />
                                    <span className="qd-item__body">
                                        <b>
                                            Cuadrante {q.number} · {q.name}
                                        </b>
                                        <small>{q.station}</small>
                                    </span>
                                    <span className={`qd-badge${q.official ? ' qd-badge--ok' : ''}`}>
                                        {q.official ? <BadgeCheck size={12} /> : <CircleDashed size={12} />} {q.official ? 'Oficial' : 'Aproximado'}
                                    </span>
                                </button>
                            ))}
                        </section>

                        <section className="panel qd-map">
                            <MapContainer center={MAP_CENTER} zoom={13} className={`qd-map__leaflet${clickMode ? ' is-picking' : ''}`} attributionControl={false}>
                                <TileLayer url={TILE_URL} />
                                {list.map((q, i) =>
                                    q.id === selectedId && form && !parsed.error ? null : (
                                        <Polygon
                                            key={q.id}
                                            positions={q.polygon}
                                            pathOptions={{
                                                color: COLORS[i % COLORS.length],
                                                weight: q.id === selectedId ? 3 : 1.5,
                                                fillOpacity: q.id === selectedId ? 0.25 : 0.1,
                                                dashArray: q.official ? undefined : '6 6'
                                            }}
                                            eventHandlers={{ click: () => !clickMode && setSelectedId(q.id) }}
                                        >
                                            <Tooltip permanent direction="center" className="qd-label">
                                                C{q.number}
                                            </Tooltip>
                                        </Polygon>
                                    )
                                )}
                                {form && parsed.points.length >= 2 && (
                                    <Polygon
                                        positions={parsed.points}
                                        pathOptions={{ color: '#b3141b', weight: 3, fillOpacity: 0.2, dashArray: parsed.error ? '4 6' : undefined }}
                                    >
                                        <Tooltip permanent direction="center" className="qd-label qd-label--edit">
                                            {selected ? `C${selected.number} (edición)` : ''}
                                        </Tooltip>
                                    </Polygon>
                                )}
                                <ClickToAdd active={clickMode} onAdd={addPoint} />
                            </MapContainer>
                            <p className="qd-legend">
                                Línea continua = oficial · línea punteada = aproximado · rojo = forma que está editando
                            </p>
                        </section>

                        <section className="panel qd-form">
                            {selected && form ? (
                                <>
                                    <h3>Cuadrante {selected.number}</h3>
                                    {selected.updatedAt && (
                                        <p className="hint">
                                            Última edición: {selected.updatedBy ?? '—'} · {formatDateLong(selected.updatedAt)}
                                        </p>
                                    )}
                                    <label className="field">
                                        <span className="field__label">Nombre</span>
                                        <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} />
                                    </label>
                                    <label className="field">
                                        <span className="field__label">Zona</span>
                                        <input className="input" value={form.zone} onChange={(e) => set('zone', e.target.value)} />
                                    </label>
                                    <label className="field">
                                        <span className="field__label">Estación de policía</span>
                                        <input className="input" value={form.station} onChange={(e) => set('station', e.target.value)} />
                                    </label>
                                    <div className="qd-eta">
                                        <label className="field">
                                            <span className="field__label">Llegada mín. (min)</span>
                                            <input className="input" type="number" min={1} value={form.etaMinMinutes} onChange={(e) => set('etaMinMinutes', Number(e.target.value))} />
                                        </label>
                                        <label className="field">
                                            <span className="field__label">Llegada máx. (min)</span>
                                            <input className="input" type="number" min={1} value={form.etaMaxMinutes} onChange={(e) => set('etaMaxMinutes', Number(e.target.value))} />
                                        </label>
                                    </div>

                                    <label className="field">
                                        <span className="field__label field__label--row">
                                            <span>Coordenadas del borde</span>
                                            <small>{parsed.points.length} vértices</small>
                                        </span>
                                        <textarea
                                            className={`input qd-coords${parsed.error ? ' input--error' : ''}`}
                                            rows={7}
                                            value={form.coords}
                                            onChange={(e) => set('coords', e.target.value)}
                                            spellCheck={false}
                                        />
                                        {parsed.error ? (
                                            <span className="field__error">{parsed.error}</span>
                                        ) : (
                                            <span className="hint">Una por línea: latitud, longitud. También puede pegar el GeoJSON oficial.</span>
                                        )}
                                    </label>
                                    <div className="qd-tools">
                                        <button className={`btn btn--xs ${clickMode ? 'btn--navy' : 'btn--ghost'}`} onClick={() => setClickMode((m) => !m)}>
                                            <MousePointerClick size={13} /> {clickMode ? 'Clic en el mapa: activo' : 'Agregar vértices con clic'}
                                        </button>
                                        <button className="btn btn--ghost btn--xs" onClick={removeLast} disabled={!form.coords.trim()}>
                                            <Undo2 size={13} /> Quitar último
                                        </button>
                                        <button className="btn btn--ghost btn--xs" onClick={() => setForm(formOf(selected))}>
                                            <RotateCcw size={13} /> Restablecer
                                        </button>
                                    </div>

                                    <label className="check">
                                        <input type="checkbox" checked={form.official} onChange={(e) => set('official', e.target.checked)} />
                                        <span>Son los límites oficiales entregados por la Policía</span>
                                    </label>

                                    {message && (
                                        <div className={`notice ${message.kind === 'ok' ? 'notice--green' : 'notice--red notice--solid'}`}>
                                            <span>
                                                {message.text}
                                                {message.warnings?.map((w) => (
                                                    <span key={w} className="qd-warning">
                                                        ⚠ {w}
                                                    </span>
                                                ))}
                                            </span>
                                        </div>
                                    )}
                                    <button className="btn btn--navy btn--block" onClick={save} disabled={saving || !!parsed.error}>
                                        <Save size={16} /> {saving ? 'Guardando…' : 'Guardar cuadrante'}
                                    </button>
                                </>
                            ) : (
                                <p className="state">Seleccione un cuadrante.</p>
                            )}
                        </section>
                    </div>
                </main>
            </div>
        </div>
    );
}
