import { Navigate, Route, Routes } from 'react-router-dom';
import ComingSoonPage from './pages/citizen/ComingSoonPage';
import ConfirmationPage from './pages/citizen/ConfirmationPage';
import ReportPage from './pages/citizen/ReportPage';
import DispatchPanelPage from './pages/operator/DispatchPanelPage';

export default function App() {
    return (
        <Routes>
            {/* Ciudadano */}
            <Route path="/reportar" element={<ReportPage />} />
            <Route path="/alerta/:id" element={<ConfirmationPage />} />
            <Route path="/inicio" element={<ComingSoonPage title="Inicio" />} />
            <Route path="/mapa" element={<ComingSoonPage title="Mapa" />} />
            <Route path="/historial" element={<ComingSoonPage title="Historial" />} />

            {/* Operadores / entes de emergencia */}
            <Route path="/operador" element={<DispatchPanelPage />} />

            <Route path="*" element={<Navigate to="/reportar" replace />} />
        </Routes>
    );
}
