import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { MapPin, Navigation } from 'lucide-react';
import { TILE_ATTRIBUTION, TILE_URL } from '../../config';
import type { GeoPoint } from '../../types';

interface Props {
    value: GeoPoint;
    landmark?: string;
    sector?: string;
    address?: string;
    accuracyM?: number;
    /** Se dispara cuando el usuario mueve el mapa (el pin queda fijo en el centro). */
    onPick: (p: GeoPoint) => void;
}

function Sync({ value, onPick }: Pick<Props, 'value' | 'onPick'>) {
    const map = useMap();
    const programmatic = useRef(false);

    useEffect(() => {
        const c = map.getCenter();
        if (Math.abs(c.lat - value.lat) < 1e-6 && Math.abs(c.lng - value.lng) < 1e-6) return;
        programmatic.current = true;
        map.flyTo([value.lat, value.lng], Math.max(map.getZoom(), 17), { duration: 0.6 });
    }, [map, value.lat, value.lng]);

    useMapEvents({
        moveend() {
            if (programmatic.current) {
                programmatic.current = false;
                return;
            }
            const c = map.getCenter();
            onPick({ lat: c.lat, lng: c.lng });
        }
    });
    return null;
}

/** Mapa para escoger la ubicación: el usuario arrastra el mapa y el pin central marca el punto. */
export default function LocationPickerMap({ value, landmark, sector, address, accuracyM, onPick }: Props) {
    return (
        <div className="pick-map">
            <MapContainer center={[value.lat, value.lng]} zoom={17} zoomControl={false} attributionControl={false} className="pick-map__leaflet">
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
                <Sync value={value} onPick={onPick} />
            </MapContainer>

            {landmark && (
                <span className="map-chip map-chip--tl">
                    <span className="map-chip__flag" /> {landmark}
                </span>
            )}
            {sector && <span className="map-chip map-chip--tr">{sector}</span>}

            <div className="pick-map__pin">
                <span className="pin-dot">
                    <MapPin size={20} />
                </span>
                <span className="pin-label">Ubicación del incidente</span>
            </div>

            <div className="pick-map__addr">
                <Navigation size={14} />
                <span>{address ?? 'Buscando dirección…'}</span>
                <b>± {accuracyM ? Math.round(accuracyM) : 3}m</b>
            </div>
        </div>
    );
}
