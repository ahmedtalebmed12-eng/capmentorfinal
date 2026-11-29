import { Head, Link, usePage } from '@inertiajs/react';
import { BookOpen, MessagesSquare, FolderOpen, ArrowRight } from 'lucide-react';
import AppLogo from '@/components/app-logo';

const activities = [
    {
        icon: BookOpen,
        title: 'Se former en quelques minutes',
        text: 'Travaillez un geste précis et retrouvez votre leçon là où vous l’avez laissée.',
        href: '/formation',
        action: 'Voir les formations',
    },
    {
        icon: MessagesSquare,
        title: 'S’exercer sur un cas concret',
        text: 'Choisissez comment répondre à une situation de classe et découvrez un conseil adapté.',
        href: '/diagnostic',
        action: 'Essayer le diagnostic',
    },
    {
        icon: FolderOpen,
        title: 'Préparer un cours adapté',
        text: 'Partez d’un modèle et composez une fiche, un exercice ou une évaluation.',
        href: '/atelier',
        action: 'Ouvrir l’atelier',
    },
];
export default function Welcome() {
    const { auth } = usePage().props;
    const entry = auth.user ? '/dashboard' : '/register';
    return (
        <main className="cap-public">
            <Head title="L’académie des professeurs" />
            <header className="cap-public-nav cap-wrap">
                <AppLogo />
                <nav>
                    <a href="#methode">La méthode</a>
                    <a href="#ressources">Les ressources</a>
                    {!auth.user && <Link href="/login">Se connecter</Link>}
                    <Link className="cap-cta" href={entry}>
                        {auth.user ? 'Mon espace' : 'Créer mon compte'}{' '}
                        <ArrowRight size={16} />
                    </Link>
                </nav>
            </header>
            <section className="cap-hero">
                <div className="cap-wrap cap-hero-grid">
                    <div>
                        <span className="cap-kicker">
                            Le compagnon des enseignants
                        </span>
                        <h1>
                            Un bon enseignant,
                            <br />
                            ça se construit.
                        </h1>
                        <h2>Un élève en confiance aussi.</h2>
                        <p>
                            Rassurez les parents, redonnez confiance aux élèves
                            et faites durer la relation. Des gestes concrets
                            pour préparer votre prochain cours.
                        </p>
                        <div className="cap-actions">
                            <Link className="cap-cta" href={entry}>
                                Commencer mon parcours <ArrowRight size={16} />
                            </Link>
                            <a className="cap-quiet" href="#methode">
                                Découvrir la méthode
                            </a>
                        </div>
                        <small>Pensé pour les enseignants au Maroc.</small>
                    </div>
                    <aside className="cap-example">
                        <div className="cap-example-top">
                            Mentor · Mise en situation <span>Exemple</span>
                        </div>
                        <div className="cap-example-body">
                            <div className="cap-case">
                                <MessagesSquare size={34} />
                                <small>Premier entretien</small>
                                <strong>
                                    Comment rassurer
                                    <br />
                                    un parent inquiet ?
                                </strong>
                            </div>
                            <div className="cap-dialog">
                                <b>Extrait d’entretien</b>
                                <small>Parent</small>
                                <p>
                                    « Mon enfant pense qu’il n’y arrivera
                                    jamais. »
                                </p>
                                <small>Enseignant</small>
                                <p>
                                    « Qu’est-ce qui lui semble le plus difficile
                                    aujourd’hui ? »
                                </p>
                            </div>
                        </div>
                    </aside>
                </div>
            </section>
            <div className="cap-wrap cap-steps">
                {[
                    'Apprendre les bons réflexes',
                    'S’entraîner sans jugement',
                    'Construire une relation durable',
                ].map((s, i) => (
                    <div key={s}>
                        <b>0{i + 1}</b>
                        {s}
                    </div>
                ))}
            </div>
            <section id="methode" className="cap-method">
                <div className="cap-wrap">
                    <span className="cap-kicker">
                        Une méthode, trois gestes
                    </span>
                    <h2>
                        Savoir quoi dire. Oser le dire. Bien préparer la suite.
                    </h2>
                    <div className="cap-cards">
                        {activities.map((a) => (
                            <article key={a.href}>
                                <a.icon size={24} />
                                <h3>{a.title}</h3>
                                <p>{a.text}</p>
                                <Link href={a.href}>{a.action} →</Link>
                            </article>
                        ))}
                    </div>
                </div>
            </section>
            <section id="ressources" className="cap-wrap cap-resources">
                <div>
                    <span className="cap-kicker">La fiche du maître</span>
                    <h2>
                        Votre prochain cours
                        <br />
                        ne part plus d’une page blanche.
                    </h2>
                </div>
                <div>
                    {[
                        'Fiche de cours',
                        'Exercices et correction',
                        'Support de séance',
                    ].map((s) => (
                        <Link key={s} href="/atelier">
                            <FolderOpen size={18} />
                            {s}
                            <ArrowRight size={16} />
                        </Link>
                    ))}
                </div>
            </section>
            <footer className="cap-wrap">
                <AppLogo />
                <span>L’académie des professeurs · Cap Mission</span>
            </footer>
        </main>
    );
}
