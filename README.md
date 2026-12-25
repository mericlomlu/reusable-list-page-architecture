# Reusable List Page Architecture

An interactive showcase of reusable, URL-driven list-page patterns built with Next.js, React, TypeScript, Tailwind CSS, and shadcn/ui.

[Live demo](https://list.mericlomlu.com) · [Architecture](https://list.mericlomlu.com/reference/architecture) · [Building Blocks](https://list.mericlomlu.com/reference/building-blocks) · [Templates](https://list.mericlomlu.com/reference/templates)

![Reusable List Page Architecture — one list-page system, four distinct product surfaces. Built with Next.js, React, TypeScript, and Tailwind CSS.](.github/assets/og-image.png)

## TL;DR

This project demonstrates how search, filters, tabs, sorting, pagination, view switching, selection, and system states can be shared across different list pages without coupling the architecture to one domain.

Components, Issues, Deployments, and Packages reuse the same URL-driven core while keeping their records, query services, controls, and presentation feature-owned. Explore the [live demo](https://list.mericlomlu.com) or read the [architecture reference](https://list.mericlomlu.com/reference/architecture).

## Why this project exists

List-heavy product surfaces often duplicate URL-state and system-state logic, or over-generalize one component until it understands every domain. This project explores a middle path: a small shared architecture with intentionally feature-owned data and presentation, validated through four contrasting examples.

## Live examples

| Example | What it demonstrates | Link |
| --- | --- | --- |
| Components | Multi-select framework filter, category and status filters, sorting, pagination, list/grid views | [/examples/components](https://list.mericlomlu.com/examples/components) |
| Issues | URL-driven status tabs, priority, label, and assignee filters, semantic selectable table (list rows on phones) and grid view, row and page-scoped select-all, indeterminate selection, demo-only bulk status actions, failure recovery that preserves selection | [/examples/issues](https://list.mericlomlu.com/examples/issues) |
| Deployments | Environment, branch, status, and date-range filters, a five-state deployment lifecycle (queued, building, ready, failed, canceled) with its own status glyphs, relative-time formatting | [/examples/deployments](https://list.mericlomlu.com/examples/deployments) |
| Packages | Dependency-type and update-status filters, package version ordering, installed vs. latest version, list/grid rendering | [/examples/packages](https://list.mericlomlu.com/examples/packages) |

## Architecture at a glance

```
URL search params → shared parser → page-owned query service → server-rendered results
```

- The URL is the shareable source of truth for search, filters (including tabs), sort, view, and pagination.
- Server Components parse the URL and query the matching feature's data.
- Focused Client Components update URL state (toolbar controls) or manage temporary interaction state (selection).
- Each example page and its matching Route Handler are separate entry points into the same page-owned query service, which returns one filtered, sorted page — the page never fetches its own Route Handler.
- The Components query service asks the Spring Boot backend, through a server-only client in `src/lib/server/`. A backend failure shows the error state; nothing replaces it with mock data. Issues, Deployments, and Packages still query feature-owned in-memory datasets.

See [`/reference/architecture`](https://list.mericlomlu.com/reference/architecture) for the full request-to-render walkthrough.

## Shared core vs. feature-owned code

| Shared core — `src/features/list-page/` | Feature-owned — `src/features/*-example/` |
| --- | --- |
| Query parsing, validation, and serialization (`query-state.ts`) | Types and mock records (Components: the mapping from backend responses) |
| Search, filter, sort, and view controls, plus the mobile filter sheet | `ListQueryConfig`, including allowed filter values |
| Results layouts (list rows, `GridCard`), date formatting, and `paginate()` | Query service (filtering and sorting) |
| Pagination, active-filter links, and tabs (`buildFilterLinks`, `buildTabLinks`) | Toolbar composition and filter labels |
| Selection primitives (`use-selection`) | Rows, cards, and domain presentation |
| Loading, empty, and error states | Bulk behavior, where applicable |
| Page shell, including the live URL query strip | Route Handler, where applicable |

Features compose the shared core without modifying it.

## URL-state behavior

- Search is debounced client-side, then committed with history **replacement** so keystrokes don't flood browser history.
- Filters, sort, view, and pagination are pushed as normal navigations and stay back/forward-navigable.
- An out-of-range page number redirects to the last valid page for the current query.
- The parser normalizes hand-edited or stale URLs: unknown sort and filter values are dropped, repeated filter values are de-duplicated, and single-value filters keep their first valid value.
- Tabs are a presentation of one single-value filter (Issues uses `?status=open`), not a separate query key, so they share the same parsing, validation, and links as every other filter. Switching tabs keeps search, other filters, sort, and view.
- Demo states are explicit, opt-in query parameters — normal URLs stay clean.
- Selection is deliberately kept out of the URL: it's ephemeral, per-view interaction state, not shareable list state.
- Every list page shows its live query string under the toolbar. Parameters that just changed are briefly highlighted, and **Copy link** copies the exact URL, so you can see that each search, filter, sort, view, and page change is a URL change.

## Localization

The app is available in English and Turkish through [next-intl](https://next-intl.dev). Every route has a locale prefix (`/en/...`, `/tr/...`). Unprefixed URLs redirect to a locale, and the language toggle in the navigation switches between them.

- Locales and routing live in `src/i18n/routing.ts`; `src/proxy.ts` handles locale detection and redirects.
- Messages are split per feature under `messages/<locale>/` and loaded in `src/i18n/request.ts`.
- Filter and sort *values* in the URL are locale-independent; only their display labels are translated, so a shared link works in either language.

## Mock API

Each example also has a JSON Route Handler that calls the same query service as its page and accepts the same query parameters, including `demoState`:

```bash
curl "http://localhost:3000/api/components?search=button&sort=name"
```

Endpoints: `/api/components`, `/api/issues`, `/api/deployments`, and `/api/packages`. Issues also has `POST /api/issues/bulk`, which accepts `{ "ids": [...], "status": "..." }` and returns a mock response without saving anything.

## Adding a list page

A new example is a new feature folder plus a route; the shared core doesn't change.

1. **Model the data.** In `src/features/<name>-example/`, add types, mock records, and a `config.ts` that exports a `ListQueryConfig`: sort values, filter keys, the allowed values for each filter key, and the page size, plus a `ListRowLayout` that names each list-row cell's grid area for wide and compact containers (or reuse the shared `RECORD_ROW_LAYOUT`).
2. **Query it.** Write a query service that filters and sorts the dataset from a `ParsedListQuery`, then returns `paginate(sorted, query.page, pageSize)`.
3. **Compose the toolbar.** Build a Client Component from `SearchField`, `SingleSelectFilter` / `MultiSelectFilter` (wrapped in `FilterGroup`), `SortMenu`, and `ViewSwitcher`, wired through `useListQueryState(config)`.
4. **Render results.** Use `buildFilterLinks` with `ActiveFilters`, `ResultsView` with your own row and card renderers, and `ListEmptyState` for empty results. Add `buildTabLinks` with `ListTabs` if a single-value filter reads better as tabs.
5. **Add the route.** In `src/app/[locale]/examples/<name>/`, `page.tsx` parses the URL, calls the query service, redirects when the served page differs from the requested one, and renders `ListPageShell` with `PaginationControls`. `loading.tsx` uses `ListSkeleton`, and `error.tsx` uses `ListErrorState` with `useDemoErrorRecovery`. Optionally add `src/app/api/<name>/route.ts`, calling the same query service.
6. **Register it.** For both `en` and `tr`:
   - add a `messages/<locale>/<name>Example.json` file and import it in `src/i18n/request.ts`, which loads each namespace explicitly;
   - add the page's title, description, and eyebrow to `metadata.json` (pages read them from there);
   - add the nav label to `nav.json`.

   Then add an icon to `src/components/icons/nav-icons.tsx` and the route to `src/config/navigation.ts`, which also feeds the sitemap.

The [Components example](src/features/components-example/) is the smallest complete reference, and [Templates](https://list.mericlomlu.com/reference/templates) shows the same layers visually.

## System states and demo parameters

Every example supports intentional loading, empty, and error states through the same page-owned query service used by its Server Component page and matching mock Route Handler. An explicit `demoState` query parameter selects the state:

- `?demoState=loading`
- `?demoState=empty`
- `?demoState=error`

Try it: [Components — loading](https://list.mericlomlu.com/examples/components?demoState=loading) · [Issues — error](https://list.mericlomlu.com/examples/issues?demoState=error)

Issues also exposes an independent `bulkDemoState=error` parameter to simulate a failed bulk status update ([Issues — bulk failure](https://list.mericlomlu.com/examples/issues?bulkDemoState=error)) without affecting the list's own demo state. Nothing here is persisted — bulk status changes return a mock response, and the underlying dataset is unchanged on the next fetch.

## Accessibility and responsive behavior

- Semantic headings, landmarks, and a skip-to-content link.
- Visible `:focus-visible` treatment and fully keyboard-operable controls.
- Status uses distinct glyphs plus text labels, and Issues priority uses signal bars plus text, so nothing relies on color alone.
- Accessible mobile navigation drawer (focus trap, Escape to close, focus restoration) and a semantic, keyboard-navigable Issues table with select-all/indeterminate state.
- Labeled filters, search, and sort controls with announced result updates.
- On phones, toolbar filters collapse into a bottom sheet, the Issues table becomes selectable list rows, and the bulk-action bar pins to the bottom of the viewport.
- Reduced-motion support, and responsive light/dark/system-theme layouts at desktop, tablet, and mobile widths.

This isn't a claim of formal WCAG certification — see [`/reference/building-blocks`](https://list.mericlomlu.com/reference/building-blocks) for how individual primitives are built.

## Technology

- [Next.js](https://nextjs.org) 16 App Router
- [React](https://react.dev) 19 with the [React Compiler](https://react.dev/learn/react-compiler)
- [next-intl](https://next-intl.dev) for English and Turkish localization
- [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS v4](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com) primitives, restyled with the Datum design tokens
- [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) typefaces
- [next-themes](https://github.com/pacocoursey/next-themes)
- [Biome](https://biomejs.dev) for linting and formatting
- [Yarn](https://yarnpkg.com)
- Deployed on [Vercel](https://vercel.com)

## Project structure

```
messages/
  en/, tr/                      Translations, one file per feature namespace
src/
  app/                          Routes (under [locale]/), Route Handlers, and file-based metadata
  assets/og/                    Fonts (with OFL licenses) for the generated Open Graph image
  components/                   Shared layout shell, icons, status glyphs, and owned shadcn/ui primitives
  config/                       Navigation config (also feeds the sitemap)
  features/
    list-page/                  Shared, reusable list-page core
    components-example/         Components vertical slice
    issues-example/             Issues vertical slice (status tabs, selection, bulk actions)
    deployments-example/        Deployments vertical slice
    packages-example/           Packages vertical slice
    overview/                   Overview page sections
    architecture-reference/     Architecture reference page
    building-blocks-reference/  Building Blocks reference page and block catalog
    templates-reference/        Templates reference page
    reference-ui/               Shared building blocks for the reference pages
  i18n/                         Locale routing, navigation helpers, and message loading
  lib/                          Site config, metadata helpers, fonts, utilities
    server/                     Server-only backend client, configuration, and logging
  proxy.ts                      next-intl locale detection and redirects
contract/                       Pinned backend contract and captured query behavior
e2e/                            Feature Maps, Playwright tests, and the full-stack runner
guardrails/                     Repository rules run by `yarn test`
```

## Local development

Requires Node.js 24 (pinned in `.nvmrc`; the test runner relies on Node's built-in TypeScript support) and Yarn 1.

```bash
yarn install
yarn dev
```

Open [http://localhost:3000](http://localhost:3000), which redirects to a locale (`/en` by default). Issues, Deployments, and Packages need nothing else: they query feature-owned mock datasets.

The Components example needs the backend from the sibling repository `reusable-list-page-backend`. Copy `.env.example` to `.env.local` and point `BACKEND_API_URL` at it. Without it, that page shows its error state; `yarn build` and `yarn verify` do not need it.

Quality checks, the same command CI runs:

```bash
yarn verify
```

It runs `yarn lint`, `yarn typecheck`, `yarn test`, `yarn contract:check` and `yarn build` in turn.

`yarn test` runs the shared core's unit tests (`src/features/list-page/*.test.ts`: URL parsing, pagination, filter and tab links) and the repository rules in `guardrails/` with Node's built-in test runner, which executes TypeScript directly, so no test framework is installed. `yarn contract:check` verifies the pinned backend contract, its generated types and the captured query behavior in `contract/`.

### End-to-end tests

```bash
yarn playwright install chromium
yarn test:e2e
```

`yarn test:e2e` needs Docker and `../reusable-list-page-backend` checked out, without changes, at the commit in `contract/source.json`; it stops otherwise. It starts PostgreSQL, applies the backend's migrations, builds and runs the backend as its read-only role, serves the production build of this app against it, and runs Playwright with axe. Nothing is mocked: the failure tests stop the real backend container. Arguments go to Playwright, for example `yarn test:e2e -g COMP-04`.

The journeys are listed in `e2e/feature-maps/`, and `yarn test` checks that rows and tests match.

## Deployment and metadata

The app is deployed on [Vercel](https://vercel.com) at [list.mericlomlu.com](https://list.mericlomlu.com), which is also configured as the metadata fallback (`NEXT_PUBLIC_SITE_URL` remains an optional override). Every route ships the essential discovery and social metadata — a favicon, app and maskable icons, a per-locale generated Open Graph image, a web app manifest, a sitemap, robots rules, canonical URLs, and `SoftwareSourceCode` structured data on the Overview page.

## Trade-offs

These are explicit scope decisions, not gaps to apologize for:

- All data is fictional. Components reads it from PostgreSQL through the backend; the other examples use feature-owned in-memory datasets. Server Component pages and Route Handlers reuse the same domain query functions, and nothing is written.
- There is no authentication.
- Automated tests cover the shared core's pure logic (URL parsing, pagination, and filter and tab links). The Components example also has end-to-end tests. Component tests and Storybook are intentionally outside this project's scope; the other pages are verified manually (Biome, TypeScript, production build, and browser inspection).
- Issues' select-all is scoped to the current page, not the full result set across pages.
- Status tabs show no per-status counts, and the phone list rows drop the table's select-all header checkbox (the bulk bar's page-scoped select-all covers it).
- Bulk status changes are applied to local state only after the mock request succeeds (never optimistically, before confirmation), and reset once the page fetches fresh data — nothing is saved server-side.

## Author

Built by [Meriç Lomlu](https://www.mericlomlu.com) ([GitHub](https://github.com/mericlomlu)).
