import { Client } from '@stomp/stompjs';
import { USE_MOCK, WS_URL } from '../config';
import { mockStore } from '../mock/mockStore';
import { getToken } from '../api/http';
import type { AlertEvent } from '../types';

/**
 * Suscripción en tiempo real (STOMP sobre /ws, autenticado con el JWT).
 *  - 'operator' → /topic/alerts        (todas las alertas, panel de despacho)
 *  - 'citizen'  → /user/queue/alerts   (cambios de estado de mis radicados)
 * Devuelve la función para cancelar.
 */
export function subscribeAlerts(callback: (event: AlertEvent) => void, audience: 'operator' | 'citizen' = 'operator'): () => void {
    if (USE_MOCK) return mockStore.subscribe(callback);

    const destination = audience === 'operator' ? '/topic/alerts' : '/user/queue/alerts';
    const client = new Client({
        brokerURL: WS_URL,
        connectHeaders: { Authorization: `Bearer ${getToken() ?? ''}` },
        reconnectDelay: 3000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        onConnect: () => {
            client.subscribe(destination, (msg) => {
                try {
                    callback(JSON.parse(msg.body) as AlertEvent);
                } catch {
                    /* noop */
                }
            });
        }
    });
    client.activate();
    return () => {
        void client.deactivate();
    };
}
