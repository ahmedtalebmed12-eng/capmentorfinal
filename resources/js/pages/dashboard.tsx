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
    diagnostic,
}: {
    profile: Profile | null;
    teacher: string;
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
        <main className="mx-auto w-full max-w-5xl space-y-8 p-5 md:p-12">
            <Head title="Mon parcours" />
            <header>
                <p className="text-sm text-muted-foreground">
                    Espace professeur / Vue d’ensemble
                </p>
                <h1 className="mt-5 font-serif text-4xl">Bonjour {teacher}.</h1>
            </header>
            <section className="rounded-xl bg-[#fcede5] p-7 text-[#232323]">
                <p className="mb-2 text-sm font-semibold text-[#963307]">
                    Votre prochaine activité
                </p>
                <h2 className="font-serif text-3xl">
                    {recommendation
                        ? recommendation[0]
                        : 'Préparer votre parcours'}
                </h2>
                <p className="mt-3 max-w-prose">
                    {recommendation
                        ? recommendation[1]
                        : 'Indiquez votre expérience et choisissez le geste que vous souhaitez travailler.'}
                </p>
                {recommendation && (
                    <p className="mt-4 text-sm">
                        Activité proposée en fonction de votre objectif déclaré.
                    </p>
                )}
            </section>
            <section className="space-y-2">
                <h2 className="font-serif text-2xl">
                    Mon diagnostic pédagogique
                </h2>
                <p>
                    {diagnostic.answered} sur {diagnostic.total} situations
                    traitées
                </p>
                <a
                    className="inline-flex rounded-md border px-4 py-3 font-medium"
                    href="/diagnostic"
                >
                    {diagnostic.answered === diagnostic.total
                        ? 'Consulter mon bilan'
                        : diagnostic.answered
                          ? 'Reprendre mon diagnostic'
                          : 'Commencer mon diagnostic'}{' '}
                    →
                </a>
            </section>
            <form
                className="grid max-w-xl gap-5"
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
    breadcrumbs: [{ title: 'Mon parcours', href: '/dashboard' }],
};
