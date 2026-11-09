import { ArrowRight, CircleCheck, Shapes } from 'lucide-react';
import { INCIDENT_TYPES, URGENCY_LEVELS } from '../../../constants/catalog';
import type { ReportDraft } from '../reportDraft';

interface Props {
    draft: ReportDraft;
    onChange: (patch: Partial<ReportDraft>) => void;
    onNext: () => void;
}

export default function StepType({ draft, onChange, onNext }: Props) {
    const ready = !!draft.type && !!draft.urgency;

    return (
        <>
            <section className="card">
                <h2 className="card__title">
                    <Shapes size={20} /> 1. Seleccione el tipo de incidente
                </h2>
                <p className="card__lead">
                    Presione la categoría que mejor describa la <b>situación en Tuluá</b>:
                </p>
                <div className="type-list" role="radiogroup" aria-label="Tipo de incidente">
                    {INCIDENT_TYPES.map(({ id, label, description, icon: Icon }) => {
                        const selected = draft.type === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                className={`type-opt${selected ? ' is-selected' : ''}`}
                                onClick={() => onChange({ type: id })}
                            >
                                <span className="type-opt__icon">
                                    <Icon size={18} />
                                </span>
                                <span className="type-opt__text">
                                    <b>{label}</b>
                                    <small>{description}</small>
                                </span>
                                {selected && <CircleCheck size={20} className="type-opt__check" />}
                            </button>
                        );
                    })}
                </div>
            </section>

            <section className="card">
                <h2 className="card__title">
                    <span className="bang">!</span> Seleccione el nivel de urgencia:
                </h2>
                <p className="card__lead">Identificador explícito para clasificación en la central de despacho:</p>
                <div className="urg-list" role="radiogroup" aria-label="Nivel de urgencia">
                    {URGENCY_LEVELS.map(({ id, code, label, tag, description, icon: Icon }) => {
                        const selected = draft.urgency === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                className={`urg-opt urg-opt--${id.toLowerCase()}${selected ? ' is-selected' : ''}`}
                                onClick={() => onChange({ urgency: id })}
                            >
                                <span className="urg-opt__icon">
                                    <Icon size={16} />
                                </span>
                                <span className="urg-opt__body">
                                    <span className="urg-opt__head">
                                        <b className="urg-opt__code">
                                            {code} {label}
                                        </b>
                                        <small className="urg-opt__tag">{tag}</small>
                                    </span>
                                    <span className="urg-opt__desc">{description}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            <button className="btn btn--navy btn--block btn--lg" disabled={!ready} onClick={onNext}>
                Continuar a Ubicación y Detalles <ArrowRight size={18} />
            </button>
            {!ready && <p className="hint hint--center">Seleccione un tipo de incidente y un nivel de urgencia para continuar.</p>}
        </>
    );
}
