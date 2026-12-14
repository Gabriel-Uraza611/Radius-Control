/*
 * Autenticación (ciudadano y operador).
 *
 *   POST /api/auth/register         RegisterRequest           -> AuthResponse (correo sin verificar)
 *   POST /api/auth/login            { identifier, password }  -> AuthResponse  (identifier = correo o cédula)
 *   GET  /api/auth/me                                         -> User
 *   POST /api/auth/verify-email     { email, code }           -> AuthResponse
 *   POST /api/auth/resend-code      { email }                 -> 204
 *   POST /api/auth/forgot-password  { email }                 -> 204
 *   POST /api/auth/reset-password   { email, code, newPassword } -> 204
 */
import { USE_MOCK } from '../config';
import type { AuthResponse, RegisterRequest, User } from '../types';
import { ApiException, http } from './http';

const post = <T>(path: string, body: unknown) => http<T>(path, { method: 'POST', body: JSON.stringify(body) });

// ---- Modo datos estáticos: cualquier contraseña sirve; si el identificador contiene "operador" entra como operador.
// ---- El código de verificación de prueba es 123456.
const mockUser = (identifier: string, verified = true): User => {
    const operator = identifier.toLowerCase().includes('operador');
    return {
        id: operator ? 'op-1' : 'cit-1',
        role: operator ? 'OPERATOR' : 'CITIZEN',
        fullName: operator ? 'Operador Central #04' : 'Ciudadano de prueba',
        email: identifier.includes('@') ? identifier : 'ciudadano@example.com',
        phone: operator ? undefined : '3001234567',
        emailVerified: verified
    };
};
const mockAuth = (user: User): Promise<AuthResponse> =>
    new Promise((r) => setTimeout(() => r({ token: `mock.${user.role}.${user.emailVerified ? 1 : 0}`, user }), 300));
const mockOk = () => new Promise<void>((r) => setTimeout(r, 300));

export const login = (identifier: string, password: string) =>
    USE_MOCK ? mockAuth(mockUser(identifier)) : post<AuthResponse>('/auth/login', { identifier, password });

export const register = (req: RegisterRequest) =>
    USE_MOCK
        ? mockAuth({ ...mockUser(req.email, false), fullName: req.fullName, phone: req.phone, documentNumber: req.documentNumber })
        : post<AuthResponse>('/auth/register', req);

export const me = () => (USE_MOCK ? Promise.resolve(mockUser('ciudadano@example.com')) : http<User>('/auth/me'));

export const verifyEmail = (email: string, code: string) => {
    if (!USE_MOCK) return post<AuthResponse>('/auth/verify-email', { email, code });
    if (code !== '123456') return Promise.reject(new ApiException(400, 'Código incorrecto (en modo demo es 123456)', 'CODE_INVALID'));
    return mockAuth(mockUser(email, true));
};

export const resendCode = (email: string) => (USE_MOCK ? mockOk() : post<void>('/auth/resend-code', { email }));

export const forgotPassword = (email: string) => (USE_MOCK ? mockOk() : post<void>('/auth/forgot-password', { email }));

export const resetPassword = (email: string, code: string, newPassword: string) =>
    USE_MOCK ? mockOk() : post<void>('/auth/reset-password', { email, code, newPassword });
