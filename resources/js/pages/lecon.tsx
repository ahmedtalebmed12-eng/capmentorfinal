import { Head, Link } from '@inertiajs/react';
import { useRef, useState } from 'react';
type Lesson = {
    id: number;
    title: string;
    module: string;
    objective: string;
    transcript: string;
    hasVideo: boolean;
};
export default function Lecon({
    lesson,
    seconds,
}: {
    lesson: Lesson;
    seconds: number;
}) {
    const [status, setStatus] = useState('');
    const pending = useRef(false);
    const last = useRef(seconds);
    async function save(time: number) {
        const position = Math.floor(time);
        if (pending.current || position === last.current) return;
        pending.current = true;
        try {
            const token = document.cookie
                .split('; ')
                .find((c) => c.startsWith('XSRF-TOKEN='))
                ?.slice(11);
            const response = await fetch(
                '/formation/' + lesson.id + '/progression',
                {
                    method: 'PUT',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        'X-XSRF-TOKEN': decodeURIComponent(token ?? ''),
                    },
                    body: JSON.stringify({ seconds: position }),
                },
            );
            if (!response.ok || response.redirected) throw new Error();
            last.current = position;
            setStatus('Position de lecture enregistrée.');
        } catch {
            setStatus('La position de lecture n’a pas pu être enregistrée.');
        } finally {
            pending.current = false;
        }
    }
    return (
        <main className="mx-auto w-full max-w-3xl space-y-6 p-5 md:p-12">
            <Head title={lesson.title} />
            <Link href="/formation" className="underline">
                Retour au catalogue
            </Link>
            <header>
                <p>{lesson.module}</p>
                <h1 className="font-serif text-4xl">{lesson.title}</h1>
            </header>
            <p>{lesson.objective}</p>
            {lesson.hasVideo && (
                <>
                    <video
                        controls
                        preload="metadata"
                        className="w-full"
                        src={'/formation/' + lesson.id + '/video'}
                        onLoadedMetadata={(e) => {
                            e.currentTarget.currentTime = Math.min(
                                seconds,
                                e.currentTarget.duration || seconds,
                            );
                        }}
                        onTimeUpdate={(e) => {
                            if (
                                Math.abs(
                                    e.currentTarget.currentTime - last.current,
                                ) >= 5
                            )
                                void save(e.currentTarget.currentTime);
                        }}
                        onPause={(e) => void save(e.currentTarget.currentTime)}
                    />
                    <p role="status">{status}</p>
                </>
            )}
            <section className="leading-7 whitespace-pre-wrap">
                {lesson.transcript}
            </section>
        </main>
    );
}
