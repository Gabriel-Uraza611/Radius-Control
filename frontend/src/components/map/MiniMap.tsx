import { MapContainer, TileLayer } from 'react-leaflet';
import { MapPin } from 'lucide-react';
import { TILE_URL } from '../../config';
import type { GeoPoint } from '../../types';

/** Mapa estático de solo lectura con pin al centro. */
export default function MiniMap({ point, label = 'Geolocalización fijada', zoom = 14 }: { point: GeoPoint; label?: string; zoom?: number }) {
    return (
        <div className="mini-map">
            <MapContainer
                center={[point.lat, point.lng]}
                zoom={zoom}
                zoomControl={false}
                attributionControl={false}
                dragging={false}
                scrollWheelZoom={false}
                doubleClickZoom={false}
                touchZoom={false}
                keyboard={false}
                className="mini-map__leaflet"
            >
                <TileLayer url={TILE_URL} />
            </MapContainer>
            <span className="mini-map__pin">
                <MapPin size={22} fill="#b3141b" color="#fff" />
            </span>
            <span className="mini-map__chip">
                <span className="mini-map__dot" /> {label}
            </span>
        </div>
    );
}
