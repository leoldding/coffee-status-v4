---
version: 1
slug: "frontend-src-pages-home-tsx"
primary_target: "frontend/src/pages/Home.tsx"
related_targets: ["frontend/src/pages/Admin.tsx","frontend/src/pages/404.tsx"]
---

# Surface: coffee status (Home, Admin, 404)

Scope: frontend/src/pages/Home.tsx (primary), Admin.tsx, 404.tsx, index.css, index.html. Mode: read (one-glance answer); Admin is a small operate screen in the same world. Audience and job: see PRODUCT.md. Constraints: light only, copy frozen, API frozen, phone-first, no new npm deps.

## Direction contract

THESIS: The answer is a glass of espresso on a sunny counter: full, pouring, or empty. Refuses the category default of a colored dot plus a word.

OWN-WORLD: Sunlit wall #f6efe4 over a counter band #e7d6bf (counter line at about 60% of the first viewport). Coffee inks: crema #d9a066, body #8a4b22, espresso #3b1f10; text ink #2b1a10, secondary #6b4a35. Status inks: Yes green-bean #4c6b3c, On the way caramel #a35d1c, Not right now espresso #3b1f10. One face, Bricolage Grotesque: answer at wdth 75 / wght 800, everything else wdth 100 / wght 400-600. Inline SVG glass with a hairline outline and a glass highlight; no cards, no shadows beyond the saucer.

STORY: A friend opens the link, sees the glass and the word together, knows in under a second whether to come by, and closes the tab. Leo taps one of three rows in Admin and sees the glass change.

FIRST VIEWPORT (390x844): question at top-left in secondary ink, 20px. Glass centered, about 160x230, sitting on the counter line with a saucer. Answer below the glass, left-aligned, condensed 800, up to 150px for "Yes", balanced onto two lines for "Not right now" without overflow. Lock link bottom-right, 40px target.

FORM: grounded list #1 (Espresso glass, chosen as IMPECCABLE'S PICK in round 2 over the assigned Cupping sheet). seed:b0118e402e6b67a3.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Signature motion: on status change the fill level animates to the new height in one 900ms exponential ease-out; On the way shows a thin pour stream from the top. Reduced motion: jump to the final state.
States: Yes = full (crema on top); On the way = about 40% plus pour stream; Not right now = empty with a faint dried ring; Checking = empty glass, "Checking…"; Couldn't check = empty glass, "Couldn't check" + Try again; unknown value = empty, "No idea yet".
