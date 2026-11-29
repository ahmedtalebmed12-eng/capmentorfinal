import { Head, Link } from '@inertiajs/react';
import { BookOpen } from 'lucide-react';
type Lesson = {
    id: number;
    module: string;
    title: string;
    objective: string;
    seconds: number | null;
};
export default function Formation({
    lessons,
    canManage,
}: {
    lessons: Lesson[];
    canManage: boolean;
}) {
    const current = lessons.find((l) => l.seconds) ?? lessons[0];
    return (
        <main className="cap-dashboard">
            <Head title="Ma formation" />
            <header>
                <span className="cap-kicker">Ma formation</span>
                <h1>La confiance, ça s’apprend.</h1>
                <p>
                    Des réflexes concrets. Des mots justes. Un impact dès votre
                    prochain cours.
                </p>
            </header>
            <div className="cap-course-summary">
                <BookOpen size={19} />
                <strong>
                    {lessons.length} leçon{lessons.length > 1 ? 's' : ''} au
                    catalogue
                </strong>
                {canManage && (
                    <Link href="/formation/gestion">Gérer les leçons →</Link>
                )}
            </div>
            <div className="cap-course-grid">
                <section>
                    <h2>Votre parcours</h2>
                    {lessons.length ? (
                        lessons.map((l, i) => (
                            <Link key={l.id} href={'/formation/' + l.id}>
                                <b>{String(i + 1).padStart(2, '0')}</b>
                                <span>
                                    <small>{l.module}</small>
                                    {l.title}
                                </span>
                            </Link>
                        ))
                    ) : (
                        <p>
                            Les modules seront listés ici dès leur publication.
                        </p>
                    )}
                </section>
                <article>
                    <span className="cap-kicker">
                        {current ? current.module : 'Préparer ma formation'}
                    </span>
                    <h2>
                        {current
                            ? current.title
                            : 'Faire le point sur ma pratique'}
                    </h2>
                    <p>
                        {current
                            ? current.objective
                            : 'En attendant les premières leçons, trois mises en situation vous aident à identifier le geste pédagogique à travailler.'}
                    </p>
                    <Link
                        className="cap-cta"
                        href={
                            current ? '/formation/' + current.id : '/diagnostic'
                        }
                    >
                        {current
                            ? current.seconds
                                ? 'Reprendre la leçon'
                                : 'Ouvrir la leçon'
                            : 'Ouvrir mon diagnostic'}{' '}
                        →
                    </Link>
                </article>
            </div>
        </main>
    );
}
