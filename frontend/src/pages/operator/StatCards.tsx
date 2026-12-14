import { Asterisk, Hourglass, Inbox, TrendingUp, Truck } from 'lucide-react';
import type { DispatchStats } from '../../types';
import { pad2 } from '../../utils/format';

export default function StatCards({ stats }: { stats: DispatchStats | null }) {
    const s = stats;
    const v = (n?: number, pad = false) => (n == null ? '--' : pad ? pad2(n) : String(n));
    const pct = (n?: number, of?: number) => (n != null && of ? `${Math.min(100, Math.round((n / of) * 100))}%` : '0%');

    return (
        <div className="stats">
            <article className="stat">
                <div className="stat__head">
                    <span>TOTAL ALERTAS HOY</span>
                    <span className="stat__icon stat__icon--gray">
                        <Inbox size={16} />
                    </span>
                </div>
                <div className="stat__row">
                    <b className="stat__value">{v(s?.totalToday)}</b>
                    {s && (
                        <span className="stat__chip stat__chip--gray">
                            <TrendingUp size={12} /> +{s.totalDeltaPct}% diurno
                        </span>
                    )}
                </div>
                <span className="stat__bar stat__bar--navy">
                    <i style={{ width: '68%' }} />
                </span>
            </article>

            <article className="stat">
                <div className="stat__head">
                    <span className="is-red">PRIORIDAD ALTA</span>
                    <span className="stat__tags">
                        <span className="tag tag--red">[A]</span>
                        <span className="stat__icon stat__icon--red">
                            <Asterisk size={16} />
                        </span>
                    </span>
                </div>
                <div className="stat__row">
                    <b className="stat__value is-red">{v(s?.highPriority, true)}</b>
                    {s && <span className="stat__chip stat__chip--red">{s.highInDispatch} en despacho</span>}
                </div>
                <span className="stat__bar stat__bar--red">
                    <i style={{ width: pct(s?.highInDispatch, s?.highPriority) }} />
                </span>
            </article>

            <article className="stat">
                <div className="stat__head">
                    <span>SIN ATENDER</span>
                    <span className="stat__tags">
                        <span className="tag tag--amber">PENDIENTE</span>
                        <span className="stat__icon stat__icon--amber">
                            <Hourglass size={16} />
                        </span>
                    </span>
                </div>
                <div className="stat__row">
                    <b className="stat__value is-amber">{v(s?.unattended, true)}</b>
                    {s && <span className="stat__note">Cola: {s.avgQueueMinutes} min</span>}
                </div>
                <span className="stat__bar stat__bar--amber">
                    <i style={{ width: pct(s?.unattended, s?.activeAlerts) }} />
                </span>
            </article>

            <article className="stat">
                <div className="stat__head">
                    <span>EN RUTA / ATENDIDAS</span>
                    <span className="stat__icon stat__icon--blue">
                        <Truck size={16} />
                    </span>
                </div>
                <div className="stat__row">
                    <b className="stat__value">{v(s?.enRoute)}</b>
                    <span className="stat__note">Tuluá Operativo</span>
                </div>
                <span className="stat__bar stat__bar--blue">
                    <i style={{ width: pct(s?.enRoute, s?.unitsAvailable) }} />
                </span>
            </article>
        </div>
    );
}
