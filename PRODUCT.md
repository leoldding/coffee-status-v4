# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Friends of Leo who open a shared link on their phone to see whether Leo is at Think Coffee right now. They glance for a couple of seconds and close it. Secondary: Leo, who sets the status from `/coffee/admin` on a phone, usually at the café.

## Product Purpose
Answer one question at a glance: "Is Leo at Think Coffee?" Success means the answer reads in under a second on a phone, and setting it takes one tap.

## Positioning
A personal, single-question status page for a small circle of friends. It is not a social app, a check-in service or a feed.

## Operating Context
Shared as a link (`leoding.com/coffee/`). Visitors come from a group chat, often outdoors or in a café in daylight. The tab may be left open and checked again later; it refreshes when brought back to the foreground.

## Capabilities and Constraints
- Three statuses: `yes` ("Yes"), `otw` ("On the way"), `no` ("Not right now"). The API stores one value; no history, no timestamp.
- Public page `/coffee/`, admin page `/coffee/admin` (signed in through the shared leoding.com auth service), 404 page.
- States: checking, answer, couldn't check (with retry), unknown value ("No idea yet").
- Admin: three buttons, with saving, saved and failed states. A lock link on the home page leads to admin.
- Stack: React 18, Vite, Tailwind v4, served from S3 under `/coffee/`. API contract and URLs are frozen.

## Brand Commitments
- Copy is fixed: "Is Leo at Think Coffee?", the three status labels, "Couldn't check", "Try again", "No idea yet", "Nothing brewing here", "Back to status", "Set status", "What friends see on the coffee page".
- Light only (confirmed 2026-12-24): a bright, warm, daylight-café feel.

## Evidence on Hand
`frontend/public/coffee_cup.png` (flat cup icon, kept as favicon). No photography.

## Product Principles
- The answer is the page; everything else recedes.
- Readable in under a second on a phone.
- Status is never carried by color alone; the label is always present.
