import React from "react";
import { Link } from "react-router-dom";
import Glass from "../components/Glass";

const NotFound: React.FC = () => {
    return (
        <main className="min-h-dvh flex flex-col">
            <div className="min-h-[60svh] flex flex-col pt-[calc(env(safe-area-inset-top)+3.5rem)] pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))]">
                <p className="mx-auto w-full max-w-2xl mb-8 text-xl md:text-2xl text-ink-2">404</p>
                <Glass level={0} className="relative z-10 mt-auto mx-auto w-[min(15rem,30svh)] md:w-[min(18rem,36svh)] translate-y-[2.76%]" />
            </div>

            <div className="grow bg-counter pt-10 md:pt-12 pb-[calc(env(safe-area-inset-bottom)+3rem)] pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))]">
                <div className="mx-auto w-full max-w-2xl flex flex-col items-start gap-6">
                    <h1 className="text-5xl md:text-7xl font-extrabold [font-stretch:75%] tracking-[-0.03em] leading-[0.9] text-balance text-ink">Nothing brewing here</h1>
                    <Link
                        to="/"
                        className="h-11 px-5 rounded-full border border-ink/30 flex items-center text-base font-medium text-ink hover:bg-wall/60 hover:border-ink/50 active:bg-wall transition-colors duration-150 ease-out"
                    >
                        Back to status
                    </Link>
                </div>
            </div>
        </main>
    );
};

export default NotFound;
