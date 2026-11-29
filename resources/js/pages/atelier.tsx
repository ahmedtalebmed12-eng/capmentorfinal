import { Form, Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
export default function Atelier({
    projects,
    templates,
}: {
    templates: Record<string, string>;
    projects: { id: number; title: string; revision: number }[];
}) {
    return (
        <main className="mx-auto w-full max-w-3xl space-y-6 p-5 md:p-12">
            <Head title="Atelier pédagogique" />
            <h1 className="font-serif text-4xl">Atelier pédagogique</h1>
            <Form action="/atelier" method="post" className="grid gap-3">
                {({ processing, errors }) => (
                    <>
                        <label>
                            Nom de la fiche
                            <input
                                className="block w-full rounded border p-2"
                                name="title"
                                required
                                maxLength={180}
                            />
                        </label>
                        <label>
                            Modèle
                            <select name="template">
                                {Object.entries(templates).map(
                                    ([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ),
                                )}
                            </select>
                        </label>
                        <div role="alert">
                            {errors.title || errors.template}
                        </div>
                        <Button disabled={processing}>
                            Créer une fiche LaTeX
                        </Button>
                    </>
                )}
            </Form>
            <h2 className="font-serif text-2xl">Mes projets</h2>
            {projects.length === 0 && (
                <p>Vos fiches enregistrées apparaîtront ici.</p>
            )}
            {projects.map((p) => (
                <Link
                    key={p.id}
                    href={'/atelier/' + p.id}
                    className="block rounded-lg border p-4"
                >
                    {p.title} · version {p.revision}
                </Link>
            ))}
        </main>
    );
}
