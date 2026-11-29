import { Head, Link } from '@inertiajs/react';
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
    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 p-5 md:p-12">
            <Head title="Formation" />
            <h1 className="font-serif text-4xl">Ma formation</h1>
            {canManage && (
                <Link href="/formation/gestion" className="underline">
                    Gérer les leçons
                </Link>
            )}
            {lessons.length === 0 && (
                <p>Les leçons apparaîtront ici dès leur publication.</p>
            )}
            {lessons.map((l) => (
                <article key={l.id} className="space-y-2 rounded-xl border p-6">
                    <p>{l.module}</p>
                    <h2 className="font-serif text-2xl">{l.title}</h2>
                    <p>{l.objective}</p>
                    <Link className="underline" href={'/formation/' + l.id}>
                        {l.seconds ? 'Reprendre la leçon' : 'Ouvrir la leçon'}
                    </Link>
                </article>
            ))}
        </main>
    );
}
