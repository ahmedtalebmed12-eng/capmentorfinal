import { Head } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

const objectives = {
    confiance: [
        'Créer un climat de confiance',
        'Au début du cours, demandez à l’élève de raconter une réussite récente. Appuyez votre première activité sur ce qu’il sait déjà faire.',
    ],
    comprehension: [
        'Repérer les incompréhensions',
        'Invitez l’élève à expliquer une démarche à voix haute. Relevez la première étape qui lui pose difficulté et vérifiez-la ensemble.',
    ],
    feedback: [
        'Formuler un retour utile',
        'Choisissez une production et préparez deux observations précises. Invitez ensuite l’élève à essayer une modification ciblée.',
    ],
} as const;
type Profile = {
    revision: number;
    experience: string | null;
    years: number | null;
    objective: keyof typeof objectives | null;
};

export default function Dashboard({
    profile,
    teacher,
    lessonCount,
    projectCount,
    diagnostic,
}: {
    profile: Profile | null;
    teacher: string;
    lessonCount: number;
    projectCount: number;
    diagnostic: { answered: number; total: number };
}) {
    const [data, setData] = useState({
        experience: profile?.experience ?? '',
        years: String(profile?.years ?? ''),
        objective: profile?.objective ?? '',
    });
    const [saved, setSaved] = useState(data);
    const [status, setStatus] = useState<
        'idle' | 'saving' | 'saved' | 'error' | 'conflict'
    >('idle');
    const [error, setError] = useState('');
    const revision = useRef(profile?.revision ?? 0);
    const busy = useRef(false);
    const dirty = data !== saved;
    const save = useCallback(async () => {
        if (!dirty || busy.current || status === 'conflict') return;
        busy.current = true;
        setStatus('saving');
        try {
            const token = document.cookie
                .split('; ')
                .find((c) => c.startsWith('XSRF-TOKEN='))
                ?.slice(11);
            const response = await fetch('/mon-parcours/brouillon', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': decodeURIComponent(token ?? ''),
                },
                body: JSON.stringify({ ...data, revision: revision.current }),
            });
            if (response.status === 409) {
                setStatus('conflict');
                return;
            }
            if (!response.ok) {
                throw new Error(
                    response.status === 422
                        ? 'Vérifiez les réponses et le nombre d’années (0 à 80).'
                        : 'Enregistrement impossible. Vérifiez votre connexion et réessayez.',
                );
            }
            const result = await response.json();
            revision.current = result.revision;
            setSaved(data);
            setStatus('saved');
        } catch (cause) {
            setError(
                cause instanceof Error && cause.name === 'Error'
                    ? cause.message
                    : 'Connexion interrompue. Réessayez.',
            );
            setStatus('error');
        } finally {
            busy.current = false;
        }
    }, [data, dirty, status]);
    useEffect(() => {
        if (
            !dirty ||
            status === 'saving' ||
            status === 'conflict' ||
            status === 'error'
        )
            return;
        const timer = window.setTimeout(() => void save(), 450);
        return () => window.clearTimeout(timer);
    }, [dirty, save, status]);
    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);
    function edit(field: keyof typeof data, value: string) {
        setData((previous) => ({
            ...previous,
            [field]: value,
            ...(field === 'experience' && value !== 'pratique'
                ? { years: '' }
                : {}),
        }));
        if (status === 'error') setStatus('idle');
    }
    const recommendation =
        saved.objective &&
        objectives[saved.objective as keyof typeof objectives];
    return (
        <main className="cap-dashboard">
            <Head title="Vue d’ensemble" />
            <header>
                <h1>Chaque élève mérite de prendre confiance.</h1>
                <p>
                    Bonjour {teacher}. Un petit pas aujourd’hui, un meilleur
                    enseignant demain.
                </p>
            </header>
            <section className="cap-next">
                <div>
                    <small>Votre prochaine victoire</small>
                    <h2>
                        {recommendation
                            ? recommendation[0]
                            : 'Préparer votre parcours'}
                    </h2>
                    <p>
                        {recommendation
                            ? recommendation[1]
                            : 'Choisissez le geste pédagogique que vous souhaitez travailler lors de votre prochain cours.'}
                    </p>
                    <a href="#profil" className="cap-cta">
                        Ajuster mon objectif →
                    </a>
                </div>
                <aside>
                    <span>Votre diagnostic initial</span>
                    <strong>
                        {Math.round(
                            (diagnostic.answered * 100) / diagnostic.total,
                        )}
                        <sup> %</sup>
                    </strong>
                    <p>
                        {diagnostic.answered} sur {diagnostic.total} situations
                        traitées
                    </p>
                    <progress
                        value={diagnostic.answered}
                        max={diagnostic.total}
                    />
                </aside>
            </section>
            <div className="cap-metrics">
                {[
                    [
                        'Situations traitées',
                        diagnostic.answered,
                        'Diagnostic pédagogique',
                    ],
                    [
                        'Leçons disponibles',
                        lessonCount,
                        'Catalogue de formation',
                    ],
                    ['Fiches créées', projectCount, 'Atelier pédagogique'],
                ].map(([label, n, detail]) => (
                    <article key={label}>
                        <span>{label}</span>
                        <strong>{n}</strong>
                        <small>{detail}</small>
                    </article>
                ))}
            </div>
            <div className="cap-day">
                <section>
                    <h2>Votre plan du jour</h2>
                    {[
                        [
                            diagnostic.answered === diagnostic.total
                                ? 'Consulter mon bilan'
                                : diagnostic.answered
                                  ? 'Reprendre mon diagnostic'
                                  : 'Commencer mon diagnostic',
                            'Mises en situation',
                            '/diagnostic',
                        ],
                        [
                            'Explorer ma formation',
                            'Gestes professionnels',
                            '/formation',
                        ],
                        [
                            'Préparer le prochain cours',
                            'Atelier pédagogique',
                            '/atelier',
                        ],
                    ].map(([name, detail, href], i) => (
                        <a key={href} href={href}>
                            <b>0{i + 1}</b>
                            <span>
                                <strong>{name}</strong>
                                <small>{detail}</small>
                            </span>
                            →
                        </a>
                    ))}
                </section>
                <aside>
                    <small>Le réflexe relationnel</small>
                    <h2>
                        Écouter avant
                        <br />
                        de proposer.
                    </h2>
                    <p>
                        « Qu’est-ce qui vous préoccupe le plus dans sa scolarité
                        aujourd’hui ? »
                    </p>
                </aside>
            </div>
            <form
                id="profil"
                className="cap-profile grid gap-5"
                onSubmit={(e) => {
                    e.preventDefault();
                    void save();
                }}
            >
                <h2 className="font-serif text-2xl">Mon profil pédagogique</h2>
                <label>
                    Expérience d’enseignement
                    <select
                        value={data.experience}
                        onChange={(e) => edit('experience', e.target.value)}
                    >
                        <option value="">Choisir une réponse</option>
                        <option value="debut">
                            Je prépare mon premier cours
                        </option>
                        <option value="pratique">J’ai déjà enseigné</option>
                    </select>
                </label>
                {data.experience === 'pratique' && (
                    <label>
                        Années de pratique
                        <input
                            type="number"
                            min="0"
                            max="80"

                            value={data.years}
                            onChange={(e) => edit('years', e.target.value)}
                        />
                    </label>
                )}
                <label>
                    Objectif prioritaire
                    <select
                        value={data.objective}
                        onChange={(e) => edit('objective', e.target.value)}
                    >
                        <option value="">Choisir plus tard</option>
                        {Object.entries(objectives).map(([key, [name]]) => (
                            <option value={key} key={key}>
                                {name}
                            </option>
                        ))}
                    </select>
                </label>
                <p role="status">
                    {status === 'conflict'
                        ? 'Ce profil a été modifié ailleurs. Rechargez la page pour reprendre la dernière version.'
                        : status === 'error'
                          ? error
                          : status === 'saving'
                            ? 'Enregistrement…'
                            : dirty
                              ? 'Modifications en attente…'
                              : status === 'saved'
                                ? 'Votre parcours est enregistré.'
                                : 'Vos réponses sont enregistrées automatiquement.'}
                </p>
                {status === 'conflict' ? (
                    <Button
                        type="button"
                        onClick={() => window.location.reload()}
                    >
                        Recharger le profil
                    </Button>
                ) : (
                    <Button
                        type="submit"
                        disabled={!dirty || status === 'saving'}
                    >
                        Enregistrer mon parcours
                    </Button>
                )}
            </form>
        </main>
    );
}
Dashboard.layout = {
    breadcrumbs: [{ title: 'Vue d’ensemble', href: '/dashboard' }],
};
