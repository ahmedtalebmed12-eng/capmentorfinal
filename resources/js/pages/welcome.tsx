import { Head, Link, usePage } from '@inertiajs/react';
export default function Welcome() {
    const { auth } = usePage().props;
    return (
        <main className="min-h-screen bg-[#f8f8f8] text-[#232323]">
            <Head title="L’académie des professeurs" />
            <header className="mx-auto flex max-w-6xl items-center justify-between border-b p-6">
                <strong>Cap Mission</strong>
                <Link href={auth.user ? '/dashboard' : '/login'}>
                    {auth.user ? 'Mon espace' : 'Se connecter'} →
                </Link>
            </header>
            <section className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[3fr_2fr] md:py-32">
                <div>
                    <p className="mb-6 text-sm font-semibold tracking-widest text-[#b73b0a] uppercase">
                        L’académie des professeurs
                    </p>
                    <h1 className="font-serif text-5xl leading-tight md:text-7xl">
                        Chaque élève mérite de prendre confiance.
                    </h1>
                    <p className="my-8 max-w-md text-lg">
                        Préparez votre prochain cours à partir d’un objectif
                        pédagogique adapté à votre pratique.
                    </p>
                    <Link
                        className="inline-block rounded-md bg-[#ae390c] px-6 py-3 font-semibold text-white"
                        href={auth.user ? '/dashboard' : '/register'}
                    >
                        {auth.user
                            ? 'Reprendre mon parcours'
                            : 'Créer mon compte'}{' '}
                        →
                    </Link>
                </div>
                <aside className="self-center rounded-xl bg-[#232323] p-9 text-white">
                    <p className="text-sm text-[#f3a684]">
                        Le réflexe relationnel
                    </p>
                    <h2 className="my-5 font-serif text-4xl">
                        Écouter avant de proposer.
                    </h2>
                    <p>
                        « Qu’est-ce qui vous préoccupe le plus dans sa scolarité
                        aujourd’hui ? »
                    </p>
                </aside>
            </section>
        </main>
    );
}
