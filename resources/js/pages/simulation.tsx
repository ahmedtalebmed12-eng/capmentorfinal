import { Head, Link } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

type Emotion = 'reserved' | 'worried' | 'open';

type Line = {
    role: 'user' | 'assistant';
    text: string;
    emotion?: Emotion;
    speaker?: 'sami';
};

type Review = {
    criteria: { key: string; label: string; advice: string; quote: string }[];
    exercise: string;
};

type Simulation = {
    id: string;
    character: string;
    messages: Line[];
    revision: number;
    review: Review | null;
    maxTurns: number;
    scenario: Scenario | null;
    suggestion: Scenario | null;
};

type Character = { name: string; role: string; scenario: string };
type Scenario = Character & { title: string; focus_label: string; success: string };

async function request<T>(
    url: string,
    method: string,
    data?: object,
): Promise<T> {
    const token = document.cookie
        .split('; ')
        .find((item) => item.startsWith('XSRF-TOKEN='));
    const result = await fetch(url, {
        method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': decodeURIComponent(token?.slice(11) ?? ''),
        },
        body: data ? JSON.stringify(data) : undefined,
    });

    if (result.status === 204) {
        return undefined as T;
    }

    const payload = await result.json();
    if (!result.ok) {
        throw new Error(payload.message || 'La requête a échoué.');
    }

    return payload as T;
}

export default function SimulationPage({
    enabled,
    characters,
    active,
}: {
    enabled: boolean;
    characters: Record<string, Character>;
    active: Simulation | null;
}) {
    const [run, setRun] = useState(active);
    const [draft, setDraft] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [audioError, setAudioError] = useState('');
    const [playing, setPlaying] = useState<number | null>(null);
    const [choosing, setChoosing] = useState(false);
    const mouth = useRef<HTMLSpanElement>(null);
    const player = useRef<{
        audio: HTMLAudioElement;
        context: AudioContext;
        analyser: AnalyserNode;
        frame: number;
    } | null>(null);

    useEffect(
        () => () => {
            const current = player.current;
            if (current) {
                cancelAnimationFrame(current.frame);
                current.audio.pause();
                current.audio.removeAttribute('src');
                current.audio.load();
                void current.context.close();
            }
            player.current = null;
        },
        [],
    );

    const character = run ? (run.scenario ?? characters[run.character]) : null;
    const last =
        run?.messages.findLastIndex((line) => line.role === 'assistant') ?? -1;
    const visibleLine = run?.messages[playing ?? last];
    const emotion = visibleLine?.emotion ?? 'reserved';
    const showingChild = visibleLine?.speaker === 'sami';
    const isParent = !showingChild && run?.character !== 'yassine';
    const turns = run ? (run.messages.length - 1) / 2 : 0;
    const base = run ? '/simulation/' + run.id : '/simulation';
    const showCards = enabled && (!run || choosing);

    function stopPlayback() {
        const current = player.current;
        if (current) {
            current.audio.pause();
            cancelAnimationFrame(current.frame);
        }
        if (mouth.current) {
            mouth.current.style.transform = 'scaleY(0.45)';
        }
        setPlaying(null);
    }

    // Initialize AudioContext from the explicit listening action to satisfy browser autoplay policy.
    function preparePlayback() {
        if (!player.current) {
            const audio = new Audio();
            const context = new AudioContext();
            const analyser = context.createAnalyser();
            analyser.fftSize = 256;
            context.createMediaElementSource(audio).connect(analyser);
            analyser.connect(context.destination);
            audio.addEventListener('ended', stopPlayback);
            player.current = { audio, context, analyser, frame: 0 };
        }
        return player.current;
    }

    async function listen(index: number, url = base) {
        stopPlayback();
        setAudioError('');
        try {
            const current = preparePlayback();
            await current.context.resume();
            current.audio.src = url + '/audio/' + index;
            await current.audio.play();
            setPlaying(index);
            const samples = new Uint8Array(current.analyser.fftSize);
            function animate() {
                if (!current) {
                    return;
                }
                current.analyser.getByteTimeDomainData(samples);
                const rms = Math.sqrt(
                    samples.reduce(
                        (sum, sample) => sum + ((sample - 128) / 128) ** 2,
                        0,
                    ) / samples.length,
                );
                if (mouth.current) {
                    mouth.current.style.transform =
                        'scaleY(' + Math.min(1.5, 0.35 + rms * 6) + ')';
                }
                current.frame = requestAnimationFrame(animate);
            }
            animate();
        } catch (failure) {
            if (
                failure instanceof DOMException &&
                failure.name === 'AbortError'
            ) {
                return;
            }
            setAudioError(
                'La lecture a échoué. Réessayez avec le bouton Écouter.',
            );
        }
    }

    async function perform(action: () => Promise<void>) {
        setError('');
        setBusy(true);
        stopPlayback();
        try {
            await action();
        } catch (failure) {
            setError(
                failure instanceof Error
                    ? failure.message
                    : 'Une erreur est survenue.',
            );
        } finally {
            setBusy(false);
        }
    }

    function allowPlayback() {
        try {
            void preparePlayback().context.resume().catch(() => {});
        } catch {
            // The manual listening control remains available.
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!run || busy || !draft.trim()) {
            return;
        }
        allowPlayback();
        void perform(async () => {
            const updated = await request<Simulation>(base + '/tour', 'POST', {
                revision: run.revision,
                text: draft,
            });
            setRun(updated);
            setDraft('');
            void listen(updated.messages.length - 1);
        });
    }

    return (
        <main className="mx-auto w-full max-w-5xl space-y-6 p-5 md:p-10">
            <Head title="Simulation orale" />
            <h1 className="font-serif text-4xl">Simulation orale</h1>
            {!enabled && <p>Le simulateur local est désactivé.</p>}
            {showCards && (
                <>
                    <p>
                        Choisissez une situation fictive. Vous répondez par
                        écrit et le personnage vous parle en français.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                        {Object.entries(characters).map(([id, card]) => (
                            <button
                                key={id}
                                type="button"
                                disabled={busy}
                                className="rounded-xl border p-5 text-left hover:bg-muted disabled:opacity-60"
                                onClick={() => {
                                    allowPlayback();
                                    void perform(async () => {
                                        const created = await request<Simulation>(
                                            '/simulation',
                                            'POST',
                                            { character: id },
                                        );
                                        setRun(created);
                                        setDraft('');
                                        setAudioError('');
                                        setChoosing(false);
                                        void listen(0, '/simulation/' + created.id);
                                    });
                                }}
                            >
                                <strong className="block text-lg">
                                    {card.name} · {card.role}
                                </strong>
                                <span className="mt-2 block text-sm">
                                    {card.scenario}
                                </span>
                            </button>
                        ))}
                    </div>
                    {choosing && (
                        <Button
                            variant="outline"
                            onClick={() => setChoosing(false)}
                        >
                            Revenir à la simulation
                        </Button>
                    )}
                </>
            )}
            {run && character && !choosing && (
                <div className="grid items-start gap-6 md:grid-cols-[15rem_1fr]">
                    <aside className="rounded-xl border bg-muted/35 p-5">
                        <div
                            aria-hidden="true"
                            className="relative mx-auto mb-5 h-36 w-36 overflow-hidden rounded-full bg-orange-100"
                        >
                            <span
                                className={
                                    'absolute inset-x-[24%] top-[15%] h-[66%] rounded-t-full ' +
                                    (isParent
                                        ? 'bg-[#4b2d2b]'
                                        : 'bg-[#292520]')
                                }
                            />
                            <span className="absolute inset-x-[29%] top-[21%] h-[56%] rounded-[45%] bg-[#c58462]" />
                            <span
                                className={
                                    'absolute inset-x-[33%] top-[38%] flex justify-between transition-transform ' +
                                    (emotion === 'worried'
                                        ? '-translate-y-1'
                                        : '')
                                }
                            >
                                <span
                                    className={
                                        'h-0.5 w-3 bg-[#3d2523] ' +
                                        (emotion === 'reserved'
                                            ? '-rotate-12'
                                            : 'rotate-6')
                                    }
                                />
                                <span
                                    className={
                                        'h-0.5 w-3 bg-[#3d2523] ' +
                                        (emotion === 'reserved'
                                            ? 'rotate-12'
                                            : '-rotate-6')
                                    }
                                />
                            </span>
                            <span className="absolute inset-x-[34%] top-[45%] flex justify-between">
                                <span className="size-1.5 rounded-full bg-[#3d2523]" />
                                <span className="size-1.5 rounded-full bg-[#3d2523]" />
                            </span>
                            <span
                                ref={mouth}
                                className={
                                    'absolute top-[62%] left-1/2 h-3 w-5 -translate-x-1/2 scale-y-[.45] bg-[#692939] ' +
                                    (emotion === 'open'
                                        ? 'rounded-b-full'
                                        : 'rounded-full')
                                }
                            />
                            <span
                                className={
                                    'absolute inset-x-[14%] top-[79%] h-[36%] rounded-t-full ' +
                                    (isParent
                                        ? 'bg-[#753c60]'
                                        : 'bg-[#155e63]')
                                }
                            />
                        </div>
                        <h2 className="text-xl font-semibold">
                            {showingChild ? 'Sami' : character.name}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {showingChild ? 'Élève' : character.role}
                        </p>
                        {run.scenario && <p className="mt-3 font-medium">{run.scenario.title}</p>}
                        <p className="mt-3 text-sm">{character.scenario}</p>
                    </aside>

                    <section className="space-y-5" aria-label="Conversation">
                        <ol className="space-y-3" aria-live="polite">
                            {run.messages.map((line, index) => (
                                <li
                                    key={index}
                                    className={
                                        'rounded-xl border p-4 ' +
                                        (line.role === 'user'
                                            ? 'bg-muted'
                                            : 'bg-card')
                                    }
                                >
                                    <p className="font-semibold">
                                        {line.role === 'user'
                                            ? 'Vous'
                                            : line.speaker === 'sami' ? 'Sami' : character.name}
                                    </p>
                                    <p className="mt-1 break-words whitespace-pre-wrap">
                                        {line.text}
                                    </p>
                                    {line.role === 'assistant' && (
                                        <Button
                                            className="mt-2"
                                            variant="outline"
                                            size="sm"
                                            disabled={busy}
                                            onClick={() =>
                                                playing === index
                                                    ? stopPlayback()
                                                    : void listen(index)
                                            }
                                        >
                                            {playing === index
                                                ? 'Arrêter'
                                                : 'Écouter'}
                                        </Button>
                                    )}
                                </li>
                            ))}
                        </ol>
                        {audioError && <p role="alert">{audioError}</p>}
                        {!run.review && turns < run.maxTurns && (
                            <form className="space-y-2" onSubmit={submit}>
                                <label
                                    htmlFor="simulation-reply"
                                    className="font-medium"
                                >
                                    Votre réponse
                                </label>
                                <textarea
                                    id="simulation-reply"
                                    className="block w-full rounded-lg border bg-background p-3"
                                    rows={3}
                                    maxLength={1000}
                                    value={draft}
                                    onChange={(event) =>
                                        setDraft(event.target.value)
                                    }
                                    required
                                />
                                <Button
                                    type="submit"
                                    disabled={busy || !draft.trim()}
                                >
                                    Répondre
                                </Button>
                            </form>
                        )}
                        {busy && (
                            <p role="status">Traitement sur le moteur local…</p>
                        )}
                        {!run.review && turns >= 2 && (
                            <Button
                                variant="outline"
                                disabled={busy}
                                onClick={() =>
                                    void perform(async () => {
                                        setRun(
                                            await request<Simulation>(
                                                base + '/bilan',
                                                'POST',
                                                { revision: run.revision },
                                            ),
                                        );
                                    })
                                }
                            >
                                Terminer et voir le bilan
                            </Button>
                        )}
                        {run.review && (
                            <section className="space-y-4 rounded-xl border p-5">
                                <h2 className="text-xl font-semibold">
                                    Bilan pédagogique
                                </h2>
                                {run.review.criteria.map((item) => (
                                    <div key={item.key}>
                                        <h3 className="font-medium">
                                            {item.label}
                                        </h3>
                                        {item.quote && (
                                            <blockquote className="text-sm text-muted-foreground">
                                                « {item.quote} »
                                            </blockquote>
                                        )}
                                        <p>{item.advice}</p>
                                    </div>
                                ))}
                                <div>
                                    <h3 className="font-medium">
                                        À travailler
                                    </h3>
                                    <p>{run.review.exercise}</p>
                                    <Link
                                        href="/formation"
                                        className="underline"
                                    >
                                        Voir les formations
                                    </Link>
                                </div>
                                <div className="space-y-3 border-t pt-4">
                                    <h3 className="font-semibold">Prochaine mise en situation</h3>
                                    {run.suggestion ? (
                                        <>
                                            <p className="text-sm text-muted-foreground">{run.suggestion.focus_label}</p>
                                            <h4 className="font-medium">{run.suggestion.title}</h4>
                                            <p>{run.suggestion.scenario}</p>
                                            <p className="text-sm"><strong>Objectif</strong> · {run.suggestion.success}</p>
                                            <Button disabled={busy} onClick={() => {
                                                allowPlayback();
                                                void perform(async () => {
                                                    const created = await request<Simulation>(base + '/scenario/lancer', 'POST');
                                                    setRun(created);
                                                    setDraft('');
                                                    setAudioError('');
                                                    if (!created.review && created.revision === 0) {
                                                        void listen(0, '/simulation/' + created.id);
                                                    }
                                                });
                                            }}>Lancer cette situation</Button>
                                        </>
                                    ) : (
                                        <>
                                            <p>Créez une mise en situation à partir de votre bilan.</p>
                                            <Button variant="outline" disabled={busy} onClick={() =>
                                                void perform(async () => setRun(
                                                    await request<Simulation>(base + '/scenario', 'POST'),
                                                ))
                                            }>Générer une situation</Button>
                                        </>
                                    )}
                                </div>
                            </section>
                        )}
                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                    stopPlayback();
                                    setChoosing(true);
                                }}
                            >
                                {run.review ? 'Retour au catalogue' : 'Nouvelle situation'}
                            </Button>
                            <Button
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                    if (
                                        !window.confirm(
                                            'Supprimer cette simulation et son bilan ?',
                                        )
                                    ) {
                                        return;
                                    }
                                    void perform(async () => {
                                        await request<void>(base, 'DELETE');
                                        setRun(null);
                                        setDraft('');
                                    });
                                }}
                            >
                                Effacer la simulation
                            </Button>
                        </div>
                    </section>
                </div>
            )}
            {error && (
                <p role="alert" className="rounded-lg border p-3">
                    {error}
                </p>
            )}
        </main>
    );
}
