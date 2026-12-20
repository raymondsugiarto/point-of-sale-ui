# point-of-sale-ui

KasirBijak web (Admin Console, Platform Console; customer pages come in PRD phase 3). Product: `../docs/PRD.md`.
Brand: `../coffee-web/.brand/brand-guideline.md` (also `../AGENTS.md`).

Before writing or changing code in any language, read the matching standard in
`/Users/raymondsugiarto/Workspace/knowledge/` (start with its `README.md`) and follow it. They override
habits and other projects' conventions (including `receivable-*`):

| Language / area                       | Read first                           |
| ------------------------------------- | ------------------------------------ |
| Go (Fiber API)                        | `go-fiber-baseline/STANDARDS.md`     |
| React / Next.js                       | `react-nextjs-baseline/STANDARDS.md` |
| Vue / Quasar                          | `vue-quasar-baseline/STANDARDS.md`   |
| Any database, table, migration, query | `database-standards.md`              |

If the standard and a request conflict, say so and ask; do not silently deviate. Brand rules still come from
`coffee-web/.brand/brand-guideline.md`.

## Project rules

- Structure, components, styling, data fetching, API layer, forms: `docs/react-nextjs-standards.md` (copy of the knowledge baseline).
  Feature code lives in its route folder; `page.tsx` is a server component with `metadata`, the `*-view.tsx` is the client body; files stay under ~300 lines.
- Use semantic shadcn tokens only (`bg-primary`, `text-muted-foreground`, `bg-card`, `border-input`, `text-destructive`, `text-heading`). Brand values live once in
  `src/app/globals.css` (Primary Green `#4E8B3A`, Cream, Dark Espresso, dashboard `#FAFAFA`, radius 10px). No `style`, `<style>` or CSS imports.
- API: `lib/api.ts` is the only `fetch`; DTO types in `lib/<entity>-api.ts` mirror the backend names and snake_case fields. Two sessions: `console: "admin" | "platform"` picks the stored token.
- Menu: `lib/nav.ts`; page access: `lib/permissions.ts` (the API stays the source of truth and answers 403). Sidebar icons are resolved on the client (`console-layout.tsx`), never passed from a server layout.
- Copy: Indonesian by default, friendly imperative; never call KasirBijak a generic POS.
- Known caveat: white on Primary Green is about 4.1:1 (below AA for small text); keep button labels at 14px medium or larger and ask the owner before changing the brand colour.
- Before reporting done: `pnpm check && pnpm build` (Node 22).
