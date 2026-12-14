import { useEffect, useMemo, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import L from 'leaflet';
import { Circle, MapContainer, Marker, Polyline, TileLayer } from 'react-leaflet';
import { Ambulance, BriefcaseMedical, Car, Crosshair, Megaphone, Minus, Plus, Shield, ShieldAlert, TriangleAlert, type LucideIcon } from 'lucide-react';
import { MAP_CENTER, TILE_URL } from '../../config';
import { URGENCY_CODE } from '../../constants/catalog';
import type { Alert, FieldUnit, HeatPoint, IncidentType } from '../../types';

const TYPE_ICON: Record<IncidentType, LucideIcon> = {
    INSEGURIDAD: ShieldAlert,
    EMERGENCIA_MEDICA: BriefcaseMedical,
    ACCIDENTE_VIAL: Car,
    RIESGO_VIA: TriangleAlert,
    OTRO: Megaphone
};

/** Trazado aproximado del Río Tuluá. */
const RIVER: [number, number][] = [
    [4.0975, -76.226],
    [4.0925, -76.214],
    [4.0885, -76.205],
    [4.0866, -76.1975],
    [4.0852, -76.1905],
    [4.0828, -76.1815],
    [4.0795, -76.168]
];

const html = (node: JSX.Element) => renderToStaticMarkup(node);

const alertIcon = (a: Alert, selected: boolean) => {
    const Icon = TYPE_ICON[a.type];
    return L.divIcon({
        className: 'op-marker-wrap',
        iconSize: [0, 0],
        html: html(
            <div className={`op-marker op-marker--${a.urgency.toLowerCase()}${selected ? ' is-selected' : ''}`}>
                <span className="op-marker__dot">{selected ? <b>!</b> : <Icon size={14} />}</span>
                <span className="op-marker__label">
                    {a.id} {URGENCY_CODE[a.urgency]}
                </span>
            </div>
        )
    });
};

const unitIcon = (u: FieldUnit) => {
    const Icon = u.kind === 'AMBULANCIA' ? Ambulance : Shield;
    const state = u.status === 'EN_RUTA' ? 'Ruta' : u.status === 'EN_SITIO' ? 'En sitio' : 'Disponible';
    return L.divIcon({
        className: 'op-marker-wrap',
        iconSize: [0, 0],
        html: html(
            <div className={`op-unit op-unit--${u.kind.toLowerCase()}`}>
                <Icon size={12} />
                <span>
                    {u.code} ({state})
                </span>
            </div>
        )
    });
};

interface Props {
    alerts: Alert[];
    units: FieldUnit[];
    heat: HeatPoint[];
    showHeat: boolean;
    selectedId?: string;
    onSelect: (id: string) => void;
}

export default function OperationalMap({ alerts, units, heat, showHeat, selectedId, onSelect }: Props) {
    const [map, setMap] = useState<L.Map | null>(null);
    const selected = alerts.find((a) => a.id === selectedId);

    useEffect(() => {
        if (map && selected) map.flyTo([selected.location.lat, selected.location.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
    }, [map, selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    const heatLayers = useMemo(
        () =>
            heat.flatMap((h, i) =>
                [
                    { r: 520, c: '#facc15', o: 0.16 },
                    { r: 330, c: '#f97316', o: 0.2 },
                    { r: 160, c: '#dc2626', o: 0.26 }
                ].map((l, j) => (
                    <Circle
                        key={`${i}-${j}`}
                        center={[h.lat, h.lng]}
                        radius={l.r * (0.6 + 0.4 * h.weight)}
                        pathOptions={{ stroke: false, fillColor: l.c, fillOpacity: l.o * (0.5 + 0.5 * h.weight) }}
                        interactive={false}
                    />
                ))
            ),
        [heat]
    );

    return (
        <div className="op-map">
            <MapContainer
                ref={setMap}
                center={MAP_CENTER}
                zoom={14}
                zoomControl={false}
                attributionControl={false}
                className="op-map__leaflet"
            >
                <TileLayer url={TILE_URL} />
                {showHeat && heatLayers}
                <Polyline positions={RIVER} pathOptions={{ color: '#7fb2ff', weight: 3, dashArray: '6 8', opacity: 0.9 }} />
                {units.map((u) => (
                    <Marker key={u.id} position={[u.lat, u.lng]} icon={unitIcon(u)} />
                ))}
                {alerts.map((a) => (
                    <Marker
                        key={a.id}
                        position={[a.location.lat, a.location.lng]}
                        icon={alertIcon(a, a.id === selectedId)}
                        zIndexOffset={a.id === selectedId ? 1000 : 0}
                        eventHandlers={{ click: () => onSelect(a.id) }}
                    />
                ))}
            </MapContainer>

            <span className="op-map__q op-map__q--tl">CUADRANTE 1 - NORTE</span>
            <span className="op-map__q op-map__q--tr">CUADRANTE 3 - ORIENTE</span>
            <span className="op-map__q op-map__q--bl">CUADRANTE 2 - OCCIDENTE</span>
            <span className="op-map__q op-map__q--br">CUADRANTE 5 - SUR</span>

            <div className="op-map__zoom">
                <button onClick={() => map?.zoomIn()} aria-label="Acercar">
                    <Plus size={16} />
                </button>
                <button onClick={() => map?.zoomOut()} aria-label="Alejar">
                    <Minus size={16} />
                </button>
                <button onClick={() => map?.flyTo(MAP_CENTER, 14)} aria-label="Centrar en Tuluá">
                    <Crosshair size={16} />
                </button>
            </div>
        </div>
    );
}
