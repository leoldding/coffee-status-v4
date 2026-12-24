import React, { useId } from "react";

type Props = {
    level: number; // 0..1, how full the glass is
    pouring?: boolean;
    dried?: boolean; // faint ring left by the last espresso
    className?: string;
};

// Tumbler drawn in a 240x290 box: open rim at y=40, bottom at y=282, saucer centered on y=282.
const TUMBLER = "M40 40 V256 Q40 282 66 282 H174 Q200 282 200 256 V40";

const Glass: React.FC<Props> = ({ level, pouring = false, dried = false, className }) => {
    const id = useId();
    const clip = id + "clip";
    const stream = id + "stream";
    const fill = Math.min(1, Math.max(0, level));

    return (
        <svg viewBox="0 0 240 290" aria-hidden="true" focusable="false" className={className}>
            <defs>
                <clipPath id={clip}>
                    <path d={TUMBLER + " Z"} />
                </clipPath>
                {/* The stream fades in from above, as if poured from out of frame. */}
                <linearGradient id={stream} x1="0" y1="0" x2="0" y2="36" gradientUnits="userSpaceOnUse">
                    <stop offset="0" style={{ stopColor: "var(--color-body)", stopOpacity: 0 }} />
                    <stop offset="1" style={{ stopColor: "var(--color-body)" }} />
                </linearGradient>
            </defs>

            <ellipse cx="120" cy="282" rx="115" ry="8" className="fill-saucer" />
            <path d={TUMBLER + " Z"} fill="rgba(255,255,255,.35)" />

            {/* Pour stream, drawn under the coffee so it shows only between the spout and the surface. */}
            <rect
                x="118"
                y="0"
                width="4"
                height="280"
                rx="2"
                fill={`url(#${stream})`}
                className={
                    "transition-opacity duration-500 ease-out motion-reduce:transition-none " +
                    (pouring ? "opacity-100" : "opacity-0")
                }
            />
            <g clipPath={`url(#${clip})`}>
                {/* Full-height layers squashed from the glass bottom (y=282) with one scaleY transition; origin in viewBox units so Safari agrees. */}
                <g
                    className="origin-[120px_282px] transition-transform duration-900 ease-out [transform-box:view-box] motion-reduce:transition-none"
                    style={{ transform: `scaleY(${fill})` }}
                >
                    <rect x="40" y="40" width="160" height="39" className="fill-crema" />
                    <rect x="40" y="78" width="160" height="59" className="fill-body" />
                    <rect x="40" y="136" width="160" height="146" className="fill-espresso" />
                </g>
                <rect x="54" y="50" width="10" height="200" rx="5" fill="rgba(255,255,255,.55)" />
            </g>
            {dried && <ellipse cx="120" cy="268" rx="62" ry="4" fill="none" strokeWidth="2" className="stroke-body/25" />}

            <path
                d={TUMBLER}
                fill="none"
                stroke="rgba(43,26,16,.35)"
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
};

export default Glass;
