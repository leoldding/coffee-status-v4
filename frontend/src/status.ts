// Full class names so Tailwind picks them up.
export const STATUSES = {
    yes: { label: "Yes", text: "text-yes", bg: "bg-yes" },
    otw: { label: "On the way", text: "text-otw", bg: "bg-otw" },
    no: { label: "Not right now", text: "text-no", bg: "bg-no" },
} as const;

export type StatusKey = keyof typeof STATUSES;

// Only known values are trusted; anything else from the API is treated as unknown.
export const lookupStatus = (value: string) =>
    Object.prototype.hasOwnProperty.call(STATUSES, value) ? STATUSES[value as StatusKey] : undefined;
