// Full class names so Tailwind picks them up. `level` is how full the glass is.
export const STATUSES = {
    yes: { label: "Yes", text: "text-yes", level: 0.78 },
    otw: { label: "On the way", text: "text-otw", level: 0.4 },
    no: { label: "Not right now", text: "text-no", level: 0 },
} as const;

export type StatusKey = keyof typeof STATUSES;

// Only known values are trusted; anything else from the API is treated as unknown.
export const lookupStatus = (value: string) =>
    Object.prototype.hasOwnProperty.call(STATUSES, value) ? STATUSES[value as StatusKey] : undefined;
