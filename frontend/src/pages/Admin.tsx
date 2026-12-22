import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LuArrowLeft } from "react-icons/lu";

import { api, apiJson } from "../api/client";
import { STATUSES, StatusKey } from "../status";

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
                <p className="text-sm text-ink-3">Checking sign-in…</p>
            </main>
        );
    }

    if (!authenticated) {
        return null;
    }

    const saving = save.state === "saving";

    return (
        <main className="min-h-dvh flex flex-col items-center justify-center px-6 py-16">
            <div className="w-full max-w-sm flex flex-col gap-6">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl font-medium">Set status</h1>
                    <p className="text-sm text-ink-2">What friends see on the coffee page</p>
                </div>

                <div className="flex flex-col gap-2">
                    {(Object.keys(STATUSES) as StatusKey[]).map((key) => {
                        const { label, bg } = STATUSES[key];
                        const isLive = live === key;
                        return (
                            <button
                                key={key}
                                disabled={saving}
                                aria-pressed={isLive}
                                onClick={() => putStatus(key)}
                                className={
                                    "h-14 px-4 rounded-xl border flex items-center gap-3 text-left transition-colors duration-150 ease-out active:scale-[0.98] disabled:cursor-wait " +
                                    (isLive
                                        ? "bg-raised border-ink/16"
                                        : "bg-card border-ink/8 hover:bg-raised")
                                }
                            >
                                <span className={"size-2.5 rounded-full " + bg} />
                                <span className="flex-1 text-base">{label}</span>
                                <span className="text-xs text-ink-3">
                                    {save.state === "saving" && save.key === key ? "Saving…" : isLive ? "Live" : ""}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <p aria-live="polite" className="h-5 text-sm">
                    {save.state === "saved" && <span className="text-ink-2">Saved</span>}
                    {save.state === "failed" && <span className="text-no">Couldn't save, try again</span>}
                </p>

                <Link
                    to="/"
                    className="self-start h-9 -ml-2 px-2 rounded-lg flex items-center gap-2 text-sm text-ink-2 hover:text-ink hover:bg-raised transition-colors duration-150 ease-out"
                >
                    <LuArrowLeft className="size-4" />
                    Back to status
                </Link>
            </div>
        </main>
    );
};

export default Admin;
