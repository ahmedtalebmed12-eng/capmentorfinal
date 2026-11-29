import { Head, useForm } from '@inertiajs/react';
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
    experience: string;
    years: number | null;
    objective: keyof typeof objectives | null;
};

export default function Dashboard({
    profile,
    teacher,
}: {
    profile: Profile | null;
    teacher: string;
}) {
    const form = useForm({
        experience: profile?.experience ?? '',
        years: String(profile?.years ?? ''),
        objective: profile?.objective ?? '',
    });
    const recommendation = profile?.objective && objectives[profile.objective];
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
            <form
                className="grid max-w-xl gap-5"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.put('/mon-parcours', { preserveScroll: true });
                }}
            >
                <h2 className="font-serif text-2xl">Mon profil pédagogique</h2>
                <label>
                    Expérience d’enseignement
                    <select
                        required
                        value={form.data.experience}
                        onChange={(e) =>
                            form.setData('experience', e.target.value)
                        }
                    >
                        <option value="">Choisir une réponse</option>
                        <option value="debut">
                            Je prépare mon premier cours
                        </option>
                        <option value="pratique">J’ai déjà enseigné</option>
                    </select>
                </label>
                {form.data.experience === 'pratique' && (
                    <label>
                        Années de pratique
                        <input
                            type="number"
                            min="0"
                            max="80"
                            required
                            value={form.data.years}
                            onChange={(e) =>
                                form.setData('years', e.target.value)
                            }
                        />
                    </label>
                )}
                <label>
                    Objectif prioritaire
                    <select
                        value={form.data.objective}
                        onChange={(e) =>
                            form.setData('objective', e.target.value)
                        }
                    >
                        <option value="">Choisir plus tard</option>
                        {Object.entries(objectives).map(([key, [name]]) => (
                            <option value={key} key={key}>
                                {name}
                            </option>
                        ))}
                    </select>
                </label>
                <div role="alert">{Object.values(form.errors).join(' ')}</div>
                <Button type="submit" disabled={form.processing}>
                    {form.processing
                        ? 'Enregistrement…'
                        : 'Enregistrer mon parcours'}
                </Button>
                <p role="status">
                    {form.recentlySuccessful &&
                        'Votre parcours est enregistré.'}
                </p>
            </form>
        </main>
    );
}
Dashboard.layout = {
    breadcrumbs: [{ title: 'Mon parcours', href: '/dashboard' }],
};
