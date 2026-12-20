# point-of-sale-ui

Web console of **KasirBijak — the operating system for coffee businesses** (Next.js 16 · React 19 · shadcn/ui on Base UI · Tailwind v4).
Built on `react-nextjs-baseline` ([`docs/react-nextjs-standards.md`](docs/react-nextjs-standards.md)). API: [`../point-of-sale-api`](../point-of-sale-api).

| Route                                                        | Who                      | What                                                                                     |
| ------------------------------------------------------------ | ------------------------ | ---------------------------------------------------------------------------------------- |
| `/login`, `/admin`, `/admin/activity-logs`                   | Admin Organisasi, Driver | sign-in on the organization's own domain, home, audit log                                |
| `/platform/login`, `/platform`                               | platform employees       | monitoring                                                                               |
| `/platform/organizations`                                    |                          | add / edit organization (domain, time zone, status), staff users (add, password, remove) |
| `/platform/roles`, `/platform/roles/[id]`, `/platform/users` |                          | roles with their permissions, who holds which role                                       |

Menu and pages follow the signed-in user's permissions (`GET /auth/me`). Items, stock sessions, orders, locations, points, rewards and the customer pages (`/d/[qrToken]`) arrive with PRD phases 1–4.

```bash
nvm use                      # Node 22
pnpm install
pnpm dev                     # http://localhost:3060, /api forwarded to API_PROXY_TARGET (default http://localhost:3061)
pnpm check && pnpm build     # format, lint, types, tests, then the production build
```
