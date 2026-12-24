import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LuLock } from "react-icons/lu";
import { apiJson } from "../api/client";
import { STATUSES, lookupStatus } from "../status";
import Glass from "../components/Glass";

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
    const shown = error ? undefined : current;

    return (
        <main className="min-h-dvh flex flex-col">
            {/* Wall: the counter line sits on the saucer, about 60% down the first viewport. */}
            <div className="min-h-[60svh] flex flex-col pt-[calc(env(safe-area-inset-top)+3.5rem)] pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))]">
                <h1 className="mx-auto w-full max-w-2xl mb-8 text-xl md:text-2xl text-ink-2">Is Leo at Think Coffee?</h1>
                <Glass
                    level={shown?.level ?? 0}
                    pouring={shown === STATUSES.otw}
                    dried={shown === STATUSES.no}
                    className="relative z-10 mt-auto mx-auto w-[min(15rem,30svh)] md:w-[min(18rem,36svh)] translate-y-[2.76%]"
                />
            </div>

            <div className="grow bg-counter pt-8 pb-[calc(env(safe-area-inset-bottom)+4rem)] md:pb-6 pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))]">
                <div aria-live="polite" className="mx-auto w-full max-w-2xl flex flex-col items-start gap-6 md:gap-4">
                    {error ? (
                        <>
                            <p className="answer text-ink-2">Couldn't check</p>
                            <button
                                className="h-11 px-5 rounded-full border border-ink/30 text-base font-medium text-ink hover:bg-wall/60 hover:border-ink/50 active:bg-wall transition-colors duration-150 ease-out"
                                onClick={() => void getStatus()}
                            >
                                Try again
                            </button>
                        </>
                    ) : checking ? (
                        <p className="answer text-ink-2">Checking…</p>
                    ) : current ? (
                        <p className={"answer " + current.text + (current === STATUSES.yes ? " answer-short" : "")}>
                            {current.label}
                        </p>
                    ) : (
                        <p className="answer text-ink-2">No idea yet</p>
                    )}
                </div>
            </div>

            <Link
                to="/admin"
                aria-label="Admin"
                className="fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] right-[calc(env(safe-area-inset-right)+1rem)] size-10 rounded-full flex items-center justify-center text-ink-2 hover:text-ink hover:bg-wall/60 transition-colors duration-150 ease-out"
            >
                <LuLock className="size-[18px]" />
            </Link>
        </main>
    );
};

export default Home;
