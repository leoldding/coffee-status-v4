import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LuLock } from "react-icons/lu";
import { apiJson } from "../api/client";
import { lookupStatus } from "../status";

const Home: React.FC = () => {
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<boolean>(false);
    const [status, setStatus] = useState<string>("");

    const getStatus = async () => {
        setLoading(true);
        setError(false);

        try {
            const json = await apiJson<{ value: string }>("/api/v1/coffee/status");
            setStatus(json.value);
        } catch (error) {
            console.error(error);
            setError(true);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void getStatus();
        // Refresh when the visitor comes back to a tab left open.
        const onVisible = () => {
            if (document.visibilityState === "visible") void getStatus();
        };
        document.addEventListener("visibilitychange", onVisible);
        return () => document.removeEventListener("visibilitychange", onVisible);
    }, []);

    const current = lookupStatus(status);
    // Background refreshes keep showing the last answer instead of flashing "Checking".
    const checking = loading && !current;

    return (
        <main className="min-h-dvh flex flex-col items-center justify-center gap-10 px-6 py-16 text-center">
            <h1 className="text-xl md:text-2xl text-ink-2">Is Leo at Think Coffee?</h1>

            <div
                className={
                    "size-44 md:size-64 rounded-full flex items-center justify-center transition-colors duration-500 ease-out " +
                    (current && !error ? current.bg : "bg-kraft") +
                    (checking ? " animate-pulse" : "")
                }
            >
                <img
                    className="size-28 md:size-40 translate-x-1 md:translate-x-2"
                    src={`${import.meta.env.BASE_URL}coffee_cup.png`}
                    alt=""
                />
            </div>

            <div aria-live="polite" className="min-h-28 flex flex-col items-center gap-4">
                {error ? (
                    <>
                        <p className="font-serif text-5xl md:text-7xl leading-none text-ink-2">Couldn't check</p>
                        <button
                            className="h-10 px-4 rounded-lg bg-raised border border-ink/8 text-sm text-ink hover:bg-card transition-colors duration-150 ease-out active:scale-[0.98]"
                            onClick={() => void getStatus()}
                        >
                            Try again
                        </button>
                    </>
                ) : checking ? (
                    <p className="font-serif text-5xl md:text-7xl leading-none text-ink-3">Checking…</p>
                ) : current ? (
                    <p className={"font-serif text-5xl md:text-8xl leading-none tracking-[-0.02em] " + current.text}>
                        {current.label}
                    </p>
                ) : (
                    <p className="font-serif text-5xl md:text-7xl leading-none text-ink-3">No idea yet</p>
                )}
            </div>

            <Link
                to="/admin"
                aria-label="Admin"
                className="fixed bottom-6 right-6 size-10 rounded-lg flex items-center justify-center text-ink-3 hover:text-ink hover:bg-raised transition-colors duration-150 ease-out"
            >
                <LuLock className="size-[18px]" />
            </Link>
        </main>
    );
};

export default Home;
