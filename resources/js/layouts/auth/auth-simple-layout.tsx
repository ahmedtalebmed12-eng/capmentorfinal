import { Link } from '@inertiajs/react';
import AppLogo from '@/components/app-logo';
import type { AuthLayoutProps } from '@/types';
export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <main className="cap-auth">
            <aside>
                <Link href="/">
                    <AppLogo />
                </Link>
                <div>
                    <small>L’académie des professeurs</small>
                    <h2>
                        Votre prochain
                        <br />
                        déclic commence
                        <br />
                        ici.
                    </h2>
                    <p>
                        Les bons mots, les bons réflexes et les bonnes
                        ressources pour faire grandir la confiance de vos
                        élèves.
                    </p>
                    <ul>
                        <li>Des formations courtes et concrètes</li>
                        <li>Des mises en situation pédagogiques</li>
                        <li>Des supports adaptés à votre cours</li>
                    </ul>
                </div>
                <blockquote>
                    Un enseignant qui prend confiance, c’est un élève qui ose à
                    nouveau.
                </blockquote>
            </aside>
            <section>
                <Link href="/" className="cap-back">
                    ← Retour à l’accueil
                </Link>
                <div className="cap-auth-form">
                    <small>Votre espace enseignant</small>
                    <h1>{title}</h1>
                    <p>{description}</p>
                    {children}
                </div>
            </section>
        </main>
    );
}
