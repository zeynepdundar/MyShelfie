<p align="center">
  <img src="docs/banner.png" alt="MyShelfie — reading journal" width="720">
</p>

<p align="center">
  <strong>A calm, personal reading journal for iOS and the web.</strong><br>
  Keep your shelf, set a reading goal, save the lines you loved and share your year in books, in English and Turkish.
</p>

<p align="center">
  <a href="https://apps.apple.com/app/id6819281264"><img alt="Download on the App Store" src="https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/en-us" height="44"></a>
  &nbsp;
  <a href="https://myshelfie.space"><img alt="Open the web app" src="https://img.shields.io/badge/Open_the_web_app-myshelfie.space-5a2134?style=for-the-badge" height="44"></a>
</p>

<p align="center">
  <a href="#screens">Screens</a>
  &nbsp;·&nbsp; <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#architecture">Architecture</a>
  &nbsp;·&nbsp; <a href="#engineering-highlights">Engineering highlights</a>
  &nbsp;·&nbsp; <a href="#getting-started">Getting started</a>
</p>

<p align="center">
  <a href="https://github.com/zeynepdundar/Shelfie/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/zeynepdundar/Shelfie/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="App Store" src="https://img.shields.io/badge/App_Store-live-0D96F6?logo=appstore&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white">
  <img alt="Expo" src="https://img.shields.io/badge/Expo-SDK%2057-000020?logo=expo&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-Prisma%207-4169E1?logo=postgresql&logoColor=white">
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-workspaces-F69220?logo=pnpm&logoColor=white">
</p>

---

## Screens

<p align="center">
  <img src="docs/screens.png" alt="MyShelfie on iPhone: year in books, statistics, library, treasures and quotes" width="900">
</p>

## Features

- **Your shelf, organised.** Every book is *reading*, *read* or *want to read*. Swipe a book to move it to the next shelf; a finished date is the single source of truth for "read".
- **Search a catalog you own.** Title, author or ISBN search over a self-hosted catalog of 750k books built from the Open Library data dumps, with accent- and Turkish-aware matching (`İstanbul` finds `istanbul`, `Suç ve Ceza` finds `suc ve ceza`).
- **Goals and statistics.** A yearly book goal (iOS) with pace ("2 books ahead of plan"), weekly reading days with a streak, and month-by-month charts of books and pages.
- **Your year in books.** Three shareable story cards (your shelf, the quote of the year, your year in numbers), exported as 1080×1920 images straight to the share sheet or a download.
- **Treasures.** Favourite books and memorable quotes, each quote kept on its own handwritten notebook page with the book and page it came from.
- **Bring your library.** Import CSV exports from other reading apps (Goodreads, StoryGraph, 1000Kitap) with a preview before anything is written; covers and page counts are filled in from the catalog. Export books and quotes as CSV any time.
- **Start in seconds.** Begin as a guest with no sign-up; link an email (or Google, on the web) later and keep everything.
- **Yours to delete.** Download your data, then delete your account in one step; data is removed from the server and the auth provider.
- **Bilingual.** Every screen, store listing and legal page in English and Turkish.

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
| [`packages/types`](packages/types) | `Book`, `Quote` and API DTOs shared by all three apps, plus the pure CSV import/export code that web and mobile both run, published as TypeScript source. |

## Engineering highlights

**A book catalog that doesn't depend on a third-party API.**
Search used to call the Google Books API, which rate-limits and occasionally fails, a real risk during App Store review. The API now searches its own catalog:

- `catalog:download` fetches a dated Open Library snapshot from archive.org with resumable, verified downloads.
- `catalog:build` streams the multi-GB editions dump and keeps English and Turkish editions that have an ISBN, a title and a cover.
- `catalog:load` writes into `catalog_books_next`, builds the indexes, then swaps it in with a rename inside one transaction, so live search never goes down during a refresh.
- Queries use `pg_trgm` word similarity over a folded `search_text` column (lower-cased, diacritics and Turkish dotted/dotless *i* normalised on both sides), ranked by similarity and then popularity. ISBN-shaped queries go straight to an index lookup.

**One importer, every source, both platforms.**
Import lives in a shared package, so the web modal and the iOS screen run the same parser. It sniffs the header to tell a Goodreads, StoryGraph, 1000Kitap or MyShelfie file apart, decodes 1000Kitap's JSON-in-a-cell reading history and 10-point ratings, de-duplicates against the library with a Turkish-aware title key, and handles RFC 4180 quoting and Excel's `;` delimiter. The API then fills missing covers and page counts from the catalog with a single `isbn13 = ANY($1)` query, before the insert transaction. MyShelfie's own export round-trips with no loss.

**Shareable cards rendered on the device.**
The year-in-books cards are ordinary components drawn at a 540×960 design size and scaled. On the web `html-to-image` snapshots them at 2×; on iOS `react-native-view-shot` captures the same layout at 1080×1920 and hands the file to the system share sheet. Nothing is uploaded to render them.

**Goals without a cron job.**
Reading goals and reading days are two small tables (`reading_goals`, `reading_days`) with composite keys. Progress, pace and weekly streaks are derived on the client from finished dates, so the goal card, the statistics tab and the recap all agree by construction. Day toggles are optimistic.

**Guest first, account later.**
Users start with Firebase anonymous auth. Linking an email or Google account keeps the same uid, so the library on the server never has to be migrated. Deleting an email account re-authenticates *before* any data is removed, so an expired session can't leave a half-deleted account behind.

**Server state with TanStack Query.**
The web app keeps server data out of Redux: books live under one query key per user, favourite and status changes are optimistic with rollback, and the cache is cleared when the signed-in user changes.

**One design system, three surfaces.**
Colours, radii and shadows are CSS custom properties consumed by Tailwind 4 utilities on the web and mirrored in a typed `theme.ts` on mobile. The landing page previews are drawn with the real component styles and translations rather than screenshots, so they never go stale.

**Store assets as code.**
App Store screenshots are generated by a small Pillow script (`apps/mobile/store-assets/compose.py`) from raw simulator captures: headline, device frame and sizes for every required display, from one JSON file.

**Ship-safety guards.**
Production EAS builds fail fast if the API URL is missing or not HTTPS. Env values with stray quotes (a common copy-paste mistake on hosting dashboards) are normalised before the Firebase private key is parsed. An uptime monitor pings a database-free `/ping` endpoint so the free-tier API doesn't cold-start for the first user, and CI type-checks every package on each push.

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
  mobile/     Expo app, store assets and screenshot generator
packages/
  types/      Shared TypeScript types and CSV import/export
docs/         README assets
```

## Roadmap

- [x] iOS app on the App Store
- [x] Reading goals, statistics and year-in-books cards
- [x] Import from other reading apps, CSV export
- [ ] Android release
- [ ] Sign in with Apple and Google on mobile
- [ ] Add quotes from a photo of the page (on-device OCR)
- [ ] Error tracking across web, mobile and API

## Credits

Book data and covers come from [Open Library](https://openlibrary.org), with Google Books as a fallback for searches the catalog can't answer. Fonts: Fraunces, Inter and Kalam (Google Fonts, OFL).

---

<p align="center">Built by <a href="https://github.com/zeynepdundar">Zeynep Dündar</a>.</p>
