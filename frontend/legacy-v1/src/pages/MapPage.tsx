import { useState } from 'react';
import CreateAlertModal from '../components/CreateAlertModal';
import MapView from '../components/MapView';
import Navbar from '../components/Navbar';
import { useIncidents } from '../hooks/useIncidents';

type Coords = { lat: number; lng: number };

export default function MapPage() {
    const { incidents, loading, error } = useIncidents();
    const [coords, setCoords] = useState<Coords | null>(null);
    const [focus, setFocus] = useState<Coords | null>(null);
    const [locating, setLocating] = useState(false);
    const [geoError, setGeoError] = useState<string | null>(null);

    const alertNow = () => {
        if (!navigator.geolocation) {
            setGeoError('Tu navegador no soporta geolocalización');
            return;
        }
        setLocating(true);
        setGeoError(null);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                setFocus(c);
                setCoords(c);
                setLocating(false);
            },
            () => {
                setGeoError('No se pudo obtener tu ubicación. Activa el permiso de ubicación.');
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    };

    return (
        <div className="page">
            <Navbar />
            <main className="map-wrap">
                <MapView
                    incidents={incidents}
                    pending={coords}
                    focus={focus}
                    onMapClick={(lat, lng) => setCoords({ lat, lng })}
                />
                {loading && <div className="toast">Cargando incidentes...</div>}
                {error && <div className="toast toast-error">{error}</div>}
                {geoError && <div className="toast toast-error">{geoError}</div>}
                {!coords && !loading && <div className="hint">Haz clic en el mapa para crear una alerta</div>}
                <button className="sos-btn" onClick={alertNow} disabled={locating}>
                    {locating ? 'Ubicando...' : '¡ALERTA YA!'}
                </button>
            </main>
            {coords && <CreateAlertModal coords={coords} onClose={() => setCoords(null)} />}
        </div>
    );
}