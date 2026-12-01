<p align="center">
  <img src="docs/banner.png" alt="MyShelfie — reading journal" width="720">
</p>

<p align="center">
  <strong>A calm, personal reading journal for web, iOS and Android.</strong><br>
  Keep your shelf, track your progress and save the lines you loved, in English and Turkish.
</p>

<p align="center">
  <a href="https://myshelfie.space"><b>myshelfie.space</b></a>
  &nbsp;·&nbsp; <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#architecture">Architecture</a>
  &nbsp;·&nbsp; <a href="#engineering-highlights">Engineering highlights</a>
  &nbsp;·&nbsp; <a href="#getting-started">Getting started</a>
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white">
  <img alt="Expo" src="https://img.shields.io/badge/Expo-SDK%2057-000020?logo=expo&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-Prisma%207-4169E1?logo=postgresql&logoColor=white">
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-workspaces-F69220?logo=pnpm&logoColor=white">
</p>

---

## Features

- **Your shelf, organised.** Every book is *reading*, *read* or *want to read*. A finished date is the single source of truth for "read".
- **Search a catalog you own.** Title, author or ISBN search over a self-hosted catalog built from the Open Library data dumps, with accent- and Turkish-aware matching (`İstanbul` finds `istanbul`, `Suç ve Ceza` finds `suc ve ceza`).
- **Progress and ratings.** Start and finish dates, page counts, five-star ratings and notes.
- **Treasures.** Favourite books and memorable quotes, each quote kept on its own handwritten notebook page with the book and page it came from.
- **Your year in reading.** Books and pages per month, with yearly totals (web).
- **Start in seconds.** Begin as a guest with no sign-up; link an email (or Google, on the web) later and keep everything.
- **Bring your library.** Import from a CSV file and export your reading list (web).
- **Yours to delete.** One-step account deletion removes your data from the server and the auth provider.
- **Bilingual.** Every screen and legal page in English and Turkish.

No ads, no tracking, no social feed.

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    W["Web<br/>Next.js 15 · Vercel"]
    M["Mobile<br/>Expo · iOS / Android"]
  end
  A["API<br/>Express 5 · Render"]
  F["Firebase Auth<br/>ID tokens"]
  D[("App DB<br/>Postgres · Neon")]
  C[("Catalog DB<br/>Postgres + pg_trgm · Neon")]
  OL["Open Library<br/>data dumps"]

  W -- "sign in" --> F
  M -- "sign in" --> F
  W -- "REST + ID token" --> A
  M -- "REST + ID token" --> A
  A -- "verify token" --> F
  A -- "Prisma" --> D
  A -- "pg" --> C
  OL -. "build + load scripts" .-> C
```

| Package | What it is |
| --- | --- |
| [`apps/web`](apps/web) | Next.js 15 (App Router), React 19, Tailwind CSS 4, TanStack Query 5, next-intl, Recharts. Redux only holds auth state. |
| [`apps/api`](apps/api) | Express 5 + TypeScript. Prisma 7 with the `pg` driver adapter for app data, a separate raw-SQL pool for the catalog. Firebase Admin verifies every request's ID token. |
| [`apps/mobile`](apps/mobile) | Expo SDK 57, React Native, expo-router (typed routes), react-native-svg. Shares the API and types with web. |
| [`packages/types`](packages/types) | `Book`, `Quote` and API DTOs shared by all three apps, published as TypeScript source. |

## Engineering highlights

**A book catalog that doesn't depend on a third-party API.**
Search used to call the Google Books API, which rate-limits and occasionally fails, a real risk during App Store review. The API now searches its own catalog:

- `catalog:download` fetches a dated Open Library snapshot from archive.org with resumable, verified downloads.
- `catalog:build` streams the multi-GB editions dump and keeps English and Turkish editions that have an ISBN, a title and a cover.
- `catalog:load` writes into `catalog_books_next`, builds the indexes, then swaps it in with a rename inside one transaction, so live search never goes down during a refresh.
- Queries use `pg_trgm` word similarity over a folded `search_text` column (lower-cased, diacritics and Turkish dotted/dotless *i* normalised on both sides), ranked by similarity and then popularity. ISBN-shaped queries go straight to an index lookup.

**Guest first, account later.**
Users start with Firebase anonymous auth. Linking an email or Google account keeps the same uid, so the library on the server never has to be migrated. Deleting an email account re-authenticates *before* any data is removed, so an expired session can't leave a half-deleted account behind.

**Server state with TanStack Query.**
The web app keeps server data out of Redux: books live under one query key per user, favourite and status changes are optimistic with rollback, and the cache is cleared when the signed-in user changes.

**One design system, three surfaces.**
Colours, radii and shadows are CSS custom properties consumed by Tailwind 4 utilities on the web and mirrored in a typed `theme.ts` on mobile. The landing page previews are drawn with the real component styles and translations rather than screenshots, so they never go stale.

**Ship-safety guards.**
Production EAS builds fail fast if the API URL is missing or not HTTPS. Env values with stray quotes (a common copy-paste mistake on hosting dashboards) are normalised before the Firebase private key is parsed. A scheduled GitHub Action pings a database-free `/ping` endpoint so the free-tier API doesn't cold-start for the first user.

## Getting started

Requirements: Node 20+, pnpm 9, Docker (for local Postgres).

```bash
pnpm install                                   # all workspaces
docker compose up -d                           # local Postgres 16
cp apps/api/.env.example apps/api/.env         # fill in Firebase + DB values
pnpm --filter @shelfie/api db:migrate          # create tables

pnpm dev:api                                   # http://localhost:4000
pnpm dev:web                                   # http://localhost:3000
pnpm dev:mobile                                # Expo dev server
```

Book search works out of the box with a small sample catalog. To load the full catalog:

```bash
pnpm --filter @shelfie/api catalog:download    # Open Library snapshot (~12 GB)
pnpm --filter @shelfie/api catalog:build
pnpm --filter @shelfie/api catalog:load        # needs CATALOG_DATABASE_URL
```

Useful scripts from the repo root:

```bash
pnpm typecheck                                 # every package
pnpm build                                     # every package
pnpm --filter @shelfie/web <script>            # one workspace
```

Each app has its own README with environment variables and deployment notes: [web](apps/web/README.md) · [api](apps/api/README.md) · [mobile](apps/mobile/README.md).

## Project structure

```
apps/
  api/        Express API, Prisma schema, catalog scripts
  web/        Next.js app, landing page, legal pages
  mobile/     Expo app, store assets
packages/
  types/      Shared TypeScript types
docs/         README assets
```

## Credits

Book data and covers come from [Open Library](https://openlibrary.org), with Google Books as a fallback for searches the catalog can't answer. Fonts: Fraunces, Inter and Kalam (Google Fonts, OFL).

---

<p align="center">Built by <a href="https://github.com/zeynepdundar">Zeynep Dündar</a>.</p>
