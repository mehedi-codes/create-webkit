# Private Web Kit (Dashboard Starter)

Generic React 19 admin/dashboard starter — a **pure UI shell** with no backend and no data layer. Built on TanStack Router with hand-written UI on Tailwind v4 (no component library, no data-fetching lib). Point it at anything when a backend exists: add your own `fetch` API client and wire it to the pages.

**Scope:** private/authenticated applications only (dashboards, admin panels, internal tools). For public, content-heavy/marketing websites, use the Astro kit instead — `astro-kit`, to be developed later.

## Ecosystem roadmap (single monorepo + generator CLI)

Everything lives in **one monorepo** with a CLI that assembles any combination — no separate starter repos.

| Package                                          | Contents                                                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `packages/private-web-kit`                       | **this app** — TanStack dashboard frontend (REST); this repo becomes the monorepo, app moves here |
| `packages/public-web-kit`                        | Astro public/content-heavy frontend (planned)                                                     |
| `packages/ts-api-kit`                            | Hono backend (current)                                                                            |
| `packages/go-api-kit`, `packages/csharp-api-kit` | backend kits for other languages (future)                                                         |

- **Variation points (keep few):** frontend (`private-web` \| `public-web`) × backend language (`ts` \| `go` \| `csharp`) × data layer (`rest` \| `trpc` \| `graphql`). Everything else — UI kit, theme, auth UI — is shared, never a variant. Frontends are named by **use**, backends by **language** — each by the dimension that actually varies.
- **CLI (build last):** `kit create --frontend private --backend ts --data trpc` copies the chosen packages + config (copy-based generator; don't build it until the packages exist).
- **Quality bar:** CI generates every combination into temp dirs and runs `typecheck` + `build` on each.
- When the tRPC/GraphQL data layers land, the data layer (added per app) is what gets swapped per variant.

## Commands (bun only)

```sh
bun run dev         # vite dev (regenerates route tree on start)
bun run build       # vite build
bun run typecheck   # tsc -b (app + node)
bun run lint        # oxlint (lint only)
bun run fmt         # oxfmt (formatter, Prettier-compatible)
bun run fmt:check   # oxfmt --check (CI)
```

- **No test runner** — no vitest/jest config or test files exist. Don't assume one.
- **Formatter = oxfmt** (`.oxfmtrc.json`, configures Tailwind class sorting). Lint and format are separate tools — run `lint` then `fmt`.

## Data layer

**None ships with the kit.** `src/lib/` and `src/features/` were removed — the dashboard (`src/routes/page.tsx`) is a static shell with placeholder cards. When you add a backend:

- Create `src/lib/api-client.ts` with plain `fetch` (no react-query, no loaders).
- Point at your backend via `VITE_API_BASE` (absolute URL, backend must allow CORS) — recreate `.env.example` when you do; the old one was removed with the data layer. No default backend ships with the kit.
- Replace the placeholder cards in `src/routes/page.tsx` with real data.

## Auth

- **Auth demo only** — no auth client or provider ships. `__root.tsx` gates on a local `useState`: not authenticated → centered **Login** button; authenticated → sidebar shell, and the dashboard's **Logout** button flips it back. The dashboard reaches the handler via TanStack Router's `<Outlet context>` + `Route.useOutletContext()` — the pattern to replace with a real auth flow (Better Auth, OAuth, token-based, whatever your backend supports).
- The token layer is designed as a swappable seam: an auth adapter reads/writes a token (memory / localStorage / cookie), an API client attaches `Authorization: Bearer` — add both when auth exists.

## Security posture

The client is **untrusted by definition** — authorization, access control, audit logging, and session enforcement are backend responsibilities. The frontend's job is to make the client environment useless to an attacker. Reference: OWASP ASVS 5.0 (L2 target for this kit; L3 needs backend support).

**Frontend's security contribution (what a frontend can do regardless of backend):**

1. **Phishing-resistant auth** — WebAuthn/passkeys (`navigator.credentials`) as the primary factor is the L3 ceiling a frontend can reach; backend just verifies assertions. Pair with memory token + httpOnly refresh cookie flow.
2. **XSS elimination at the sink** — strict CSP (`script-src` nonces, no `unsafe-inline`) + Trusted Types so DOM sinks (`innerHTML`, `document.write`) only accept sanitized values. No `dangerouslySetInnerHTML` in this codebase.
3. **Token hygiene** — access token in memory (module state), refresh token in httpOnly cookie, single-flight 401 retry (one in-flight refresh, retry exactly once, then redirect to login). The auth seam is a swappable token store — decide storage (memory / localStorage / cookie) when auth is implemented.
4. **Session lifecycle** — idle + absolute timeouts, step-up re-auth (passkey/biometric) for sensitive actions (password change, export).
5. **Fail-closed, generic errors** — no stack traces or internals in the UI (API errors hide details); log detail to the backend.
6. **Supply chain** — `bun.lock` committed, `bun audit` in CI.

**Not worth doing (theater):** obfuscation-as-security, client-side anti-tampering, fingerprinting/bot-detection, client-side rate limiting (backend-only, ASVS 6.3.1).

**Boundary:** auth UX + client hardening live in the frontend; authorization (8.3.1), logging (16.3.x), session invalidation (7.4.1), and anti-automation (6.3.1) live in the backend. Never enforce something client-side that the backend doesn't re-enforce.

## Framework quirks (verified in config)

- **TypeScript 7** — `erasableSyntaxOnly: true`: **no enums, namespaces, or class parameter properties** (use string unions / plain classes). Also `verbatimModuleSyntax` → `import type` for types. `noUnusedLocals/Parameters` on.
- **Vite 8 (rolldown)** + React Compiler via `@rolldown/plugin-babel` + `reactCompilerPreset()`. Don't add manual memoization for compiler-handled cases.
- **TanStack Router v1** with `indexToken: "page"` / `routeToken: "layout"`: index route is `src/routes/page.tsx`, root is `src/routes/__root.tsx`. The 404 page (`src/components/not-found.tsx`) exports a component used as the root `notFoundComponent` — it is a component, NOT a route file, and lives in `src/components/` because every file in `src/routes/` is scanned by the route-tree generator. Route tree generated to **`generated/routes.ts`** (gitignored, auto-regenerated by dev/build) — never edit it, and a fresh clone needs one dev/build run before `typecheck` passes. **Router is the only TanStack package** — Query/Form/Table were removed.
- **Tailwind v4** — `@theme inline` CSS-variable tokens in `src/app.css`, class-based dark mode via `@custom-variant dark`. Design is intentionally **sharp** (`--radius: 0rem`, buttons `rounded-none`), Inter font.
- **No component library** — UI is hand-written with raw Tailwind v4 utilities. No shadcn, no Base UI, no cva/tailwind-merge, no `cn()` helper. Theme tokens (colors, radius, font) live as CSS variables in `src/app.css`; classes like `bg-card`/`text-muted-foreground` come from the `@theme inline` block mapping those variables to Tailwind utilities.

## Known stubs / gotchas

- Auth is a **UI-state demo** (see Auth) — not real. Swap it for your provider.
- Theme tokens exist in `src/app.css` (light + `.dark`), but **no theme toggle UI ships** — the mode-toggle was removed. Add one when auth/UI work returns.

## Pages (reference layout)

`/` empty dashboard (centered Logout button). `__root.tsx` is the whole layout + auth gate: **Login** button when logged out, fixed empty sidebar + routed page when logged in. That's it — the kit is intentionally minimal: `src/routes/` has only `__root.tsx` + `page.tsx`, plus the 404 component at `src/components/not-found.tsx`.

## MCP servers (configured in opencode.json)

- **better-auth** — **disabled** (`enabled: false` in `opencode.json`; auth was removed from the kit). Re-enable when auth work returns; use `search_docs`/`get_doc` for auth client config. Do **not** load the `better-auth-best-practices` skill.
- **shadcn** — **disabled** (`enabled: false`; no component library ships with this kit).
- **context7** — current docs for TanStack libs / Tailwind v4 when needed (configured in the user-global `opencode.jsonc`).
