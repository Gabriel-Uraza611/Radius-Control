import { Link } from 'react-router-dom';
import { Construction } from 'lucide-react';
import CitizenShell from '../../components/citizen/CitizenShell';

export default function ComingSoonPage({ title }: { title: string }) {
    return (
        <CitizenShell subtitle={`TULUÁ • ${title.toUpperCase()}`}>
            <section className="card state">
                <Construction size={32} />
                <h2 className="card__title">{title}</h2>
                <p className="card__lead">Esta sección estará disponible próximamente.</p>
                <Link to="/reportar" className="btn btn--navy">
                    Reportar un incidente
                </Link>
            </section>
        </CitizenShell>
    );
}
