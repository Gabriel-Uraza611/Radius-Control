import { Navigate, Route, Routes } from 'react-router-dom';
import { homeFor, useAuth } from './auth/AuthContext';
import RequireRole from './auth/RequireRole';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ComingSoonPage from './pages/citizen/ComingSoonPage';
import ConfirmationPage from './pages/citizen/ConfirmationPage';
import HistoryPage from './pages/citizen/HistoryPage';
import ReportPage from './pages/citizen/ReportPage';
import DispatchPanelPage from './pages/operator/DispatchPanelPage';
import QuadrantsPage from './pages/operator/QuadrantsPage';

function Home() {
    const { user, loading } = useAuth();
    if (loading) return <div className="state">Cargando sesión…</div>;
    return <Navigate to={homeFor(user)} replace />;
}

const citizen = (el: JSX.Element) => <RequireRole role="CITIZEN">{el}</RequireRole>;

export default function App() {
    return (
        <Routes>
            {/* Acceso */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<RegisterPage />} />
            <Route path="/verificar" element={<VerifyEmailPage />} />
            <Route path="/recuperar" element={<ForgotPasswordPage />} />

            {/* Ciudadano */}
            <Route path="/reportar" element={citizen(<ReportPage />)} />
            <Route path="/alerta/:id" element={citizen(<ConfirmationPage />)} />
            <Route path="/historial" element={citizen(<HistoryPage />)} />
            <Route path="/inicio" element={citizen(<ComingSoonPage title="Inicio" />)} />
            <Route path="/mapa" element={citizen(<ComingSoonPage title="Mapa" />)} />

            {/* Operador (sala de monitoreo) */}
            <Route
                path="/operador"
                element={
                    <RequireRole role="OPERATOR">
                        <DispatchPanelPage />
                    </RequireRole>
                }
            />

            <Route
                path="/operador/cuadrantes"
                element={
                    <RequireRole role="OPERATOR">
                        <QuadrantsPage />
                    </RequireRole>
                }
            />

            <Route path="*" element={<Home />} />
        </Routes>
    );
}
