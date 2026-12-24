import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LuArrowLeft } from "react-icons/lu";

import { api, apiJson } from "../api/client";
import { STATUSES, StatusKey } from "../status";
import Glass from "../components/Glass";

type Save = { state: "idle" } | { state: "saving"; key: StatusKey } | { state: "saved" } | { state: "failed" };

const Admin: React.FC = () => {
    const [authenticated, setAuthenticated] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [live, setLive] = useState<string>("");
    const [save, setSave] = useState<Save>({ state: "idle" });

    useEffect(() => {
        const checkAuth = async () => {
            try {
                await api("/api/v1/auth/check");
                setAuthenticated(true);
            } catch (err) {
                console.error(err);
                // api() already redirected if necessary
            } finally {
                setCheckingAuth(false);
            }
        };

        checkAuth();
        // Shows which option is live; failure just leaves none selected.
        apiJson<{ value: string }>("/api/v1/coffee/status")
            .then((json) => setLive(json.value))
            .catch(console.error);
    }, []);

    const putStatus = async (key: StatusKey) => {
        setSave({ state: "saving", key });

        try {
            await api("/api/v1/coffee/status", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    value: key,
                }),
            });
            setLive(key);
            setSave({ state: "saved" });
        } catch (err) {
            console.error(err);
            setSave({ state: "failed" });
        }
    };

    if (checkingAuth) {
        return (
            <main className="min-h-dvh flex items-center justify-center">
                <p className="text-sm text-ink-2">Checking sign-in…</p>
            </main>
        );
    }

    if (!authenticated) {
        return null;
    }

    const saving = save.state === "saving";

    return (
        <main className="min-h-dvh flex flex-col items-center bg-[linear-gradient(var(--color-wall)_60%,var(--color-counter)_60%)] pt-[calc(env(safe-area-inset-top)+3.5rem)] pb-[calc(env(safe-area-inset-bottom)+3rem)] pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))]">
            <div className="w-full max-w-md flex flex-col gap-6">
                <div className="flex flex-col gap-1">
                    <h1 className="text-3xl font-semibold tracking-[-0.01em]">Set status</h1>
                    <p className="text-sm text-ink-2">What friends see on the coffee page</p>
                </div>

                <div className="flex flex-col gap-2">
                    {(Object.keys(STATUSES) as StatusKey[]).map((key) => {
                        const { label, level } = STATUSES[key];
                        const isSaving = save.state === "saving" && save.key === key;
                        const isLive = live === key;
                        return (
                            <button
                                key={key}
                                disabled={saving}
                                aria-pressed={isLive}
                                onClick={() => putStatus(key)}
                                className={
                                    "min-h-16 px-4 py-2 rounded-2xl border flex items-center gap-4 text-left transition-colors duration-150 ease-out hover:bg-counter/50 active:bg-counter disabled:cursor-wait disabled:hover:bg-transparent " +
                                    (isLive ? "border-ink ring-1 ring-inset ring-ink" : "border-ink/20 hover:border-ink/40") +
                                    (saving && !isSaving ? " opacity-50" : "")
                                }
                            >
                                <Glass
                                    level={level}
                                    pouring={key === "otw"}
                                    dried={key === "no"}
                                    className="w-11 shrink-0"
                                />
                                <span className="flex-1 text-lg font-medium">{label}</span>
                                <span className="text-sm text-ink-2">{isSaving ? "Saving…" : isLive ? "Live" : ""}</span>
                            </button>
                        );
                    })}
                </div>

                <p aria-live="polite" className="min-h-5 text-sm">
                    {save.state === "saved" && <span className="text-ink-2">Saved</span>}
                    {save.state === "failed" && <span className="font-medium text-no">Couldn't save, try again</span>}
                </p>

                <Link
                    to="/"
                    className="self-start h-9 -ml-2 px-2 rounded-lg flex items-center gap-2 text-sm text-ink-2 hover:text-ink hover:bg-counter/50 transition-colors duration-150 ease-out"
                >
                    <LuArrowLeft className="size-4" />
                    Back to status
                </Link>
            </div>
        </main>
    );
};

export default Admin;
