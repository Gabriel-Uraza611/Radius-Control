import { ShieldAlert } from 'lucide-react';

const STEPS = ['Tipo', 'Ubicación', 'Confirmar'];

/** Tarjeta superior "Reportar Situación de Riesgo - Tuluá" con barra de 3 pasos. */
export default function ReportHero({ step }: { step: 1 | 2 | 3 }) {
    return (
        <section className="hero">
            <span className="hero__tag">CIUDAD DE TULUÁ · VÍA RÁPIDA</span>
            <div className="hero__head">
                <div>
                    <h1>Reportar Situación de Riesgo - Tuluá</h1>
                    <p>
                        Proceso de reporte en <b>3 pasos</b> sencillos
                    </p>
                </div>
                <span className="hero__badge">
                    <ShieldAlert size={20} />
                </span>
            </div>
            <ol className="steps">
                {STEPS.map((label, i) => {
                    const n = i + 1;
                    const state = n < step ? 'done' : n === step ? 'current' : 'todo';
                    return (
                        <li key={label} className={`steps__item is-${state}`}>
                            <span className="steps__num">{n}</span>
                            <span className="steps__label">{label}</span>
                            <span className="steps__bar" />
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
