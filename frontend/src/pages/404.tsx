import React from "react";
import { Link } from "react-router-dom";

const NotFound: React.FC = () => {
    return (
        <main className="min-h-dvh flex flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="font-mono text-sm text-ink-3">404</p>
            <h1 className="font-serif text-5xl md:text-6xl leading-none">Nothing brewing here</h1>
            <Link
                to="/"
                className="mt-4 h-10 px-4 rounded-lg flex items-center bg-raised border border-ink/8 text-sm hover:bg-card transition-colors duration-150 ease-out"
            >
                Back to status
            </Link>
        </main>
    );
};

export default NotFound;
