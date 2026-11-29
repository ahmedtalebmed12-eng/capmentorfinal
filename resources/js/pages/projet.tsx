import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import 'monaco-editor/esm/vs/editor/standalone/browser/standaloneLanguages';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };
monaco.languages.register({ id: 'latex' });
monaco.languages.setMonarchTokensProvider('latex', {
    tokenizer: {
        root: [
            [/%.*/, 'comment'],
            [/\\[a-zA-Z@]+/, 'keyword'],
            [/[{}]/, 'delimiter.bracket'],
        ],
    },
});

type Project = { id: number; title: string; revision: number };
export default function Projet({
    project,
    source,
}: {
    project: Project;
    source: string;
}) {
    const host = useRef<HTMLDivElement>(null);
    const initial = useRef(source);
    const form = useForm({
        title: project.title,
        source,
        revision: project.revision,
    });
    const change = useRef((value: string) => form.setData('source', value));
    change.current = (value) => form.setData('source', value);
    useEffect(() => {
        if (!host.current) return;
        const editor = monaco.editor.create(host.current, {
            value: initial.current,
            language: 'latex',
            ariaLabel: 'Source LaTeX',
            automaticLayout: true,
            minimap: { enabled: false },
            wordWrap: 'on',
            scrollBeyondLastLine: false,
        });
        const listener = editor.onDidChangeModelContent(() =>
            change.current(editor.getValue()),
        );
        const model = editor.getModel();
        return () => {
            listener.dispose();
            editor.dispose();
            model?.dispose();
        };
    }, []);
    return (
        <main className="w-full space-y-5 p-5 md:p-10">
            <Head title={project.title} />
            <Link href="/atelier" className="underline">
                Mes projets
            </Link>
            <h1 className="font-serif text-3xl">{project.title}</h1>
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.put('/atelier/' + project.id, {
                        preserveScroll: true,
                        onSuccess: (page) =>
                            form.setData(
                                'revision',
                                (page.props.project as Project).revision,
                            ),
                    });
                }}
            >
                <label>
                    Titre
                    <input
                        required
                        maxLength={180}
                        className="block w-full rounded border p-2"
                        value={form.data.title}
                        onChange={(e) => form.setData('title', e.target.value)}
                    />
                </label>
                <div ref={host} className="h-96 rounded border" />
                <p role="alert">{Object.values(form.errors).join(' ')}</p>
                <Button disabled={form.processing}>
                    Enregistrer une version
                </Button>
            </form>
            {project.revision > 1 && (
                <details>
                    <summary>Versions précédentes</summary>
                    <ul>
                        {Array.from(
                            { length: project.revision - 1 },
                            (_, i) => project.revision - 1 - i,
                        ).map((n) => (
                            <li key={n}>
                                <a
                                    href={
                                        '/atelier/' +
                                        project.id +
                                        '/sources/' +
                                        n
                                    }
                                >
                                    Télécharger la version {n}
                                </a>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
            <p role="status">Version enregistrée : {project.revision}</p>
            <a
                className="underline"
                href={'/atelier/' + project.id + '/sources/' + project.revision}
            >
                Télécharger la source .tex
            </a>
        </main>
    );
}
