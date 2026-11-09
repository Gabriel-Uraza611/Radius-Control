/// <reference types="vite/client" />

interface ImportMetaEnv {
    /** 'false' para usar la API real. Cualquier otro valor (o vacío) usa datos estáticos. */
    readonly VITE_USE_MOCK?: string;
    /** Base de la API REST. Por defecto '/api' (proxy de Vite hacia el backend). */
    readonly VITE_API_URL?: string;
    /** URL del WebSocket STOMP. Por defecto ws(s)://<host>/ws */
    readonly VITE_WS_URL?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
