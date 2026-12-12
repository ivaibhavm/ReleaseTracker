# Release Tracker

A studio release pipeline tracker built with React, TypeScript, Tailwind CSS, and Supabase for managing upcoming and published music/media releases, singer credits, distribution platforms, and automated external catalog syncing.

## Features

- **Release Pipeline Management**: Create, edit, archive, and delete releases across statuses (`Draft`, `In Production`, `In Review`, `Scheduled`, `Released`, `On Hold`) and formats (`Single`, `Album`, `EP`, `Music Video`, `Visualizer`, `Short Film`, `Feature Film`, `Documentary`).
- **Singer & Platform Tracking**: Track singer/artist names, cover artwork, planned vs. actual release dates, external links, internal studio notes, and distribution platforms (`YouTube`, `Spotify`, `Apple Music`, `SoundCloud`, `Bandcamp`, `Vimeo`, `Netflix`, `Film Festival`).
- **Multiple Views**:
  - **List View (Default)**: Compact full-width rows showing cover art, song title, singer name(s), status, and platform tags.
  - **Cards View**: Responsive grid cards with cover art overlays and timing badges.
  - **Upcoming Stage Board**: Grouped stage breakdown for unreleased projects.
- **Search, Filter & Sort**: Search by title, singer, type, or platform; filter by status, release type, platform, and date range; sort by `Name (A–Z)` (default), `Newest release`, or `Oldest release`.
- **External Catalog & Daily Auto-Fetch**:
  - Browse **Fresh & Upcoming** (30-day past + upcoming feed) and search catalog metadata directly from the **Catalog API** modal or auto-fill inside the release form.
  - Built-in **24-hour Daily Fetch Timer** that enriches releases missing cover art/links and optionally imports upcoming releases into your database.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite 7, Tailwind CSS 3, Lucide Icons
- **Backend / Database**: Supabase (`@supabase/supabase-js`)
- **External Data APIs**: ListenBrainz Fresh Releases API, MusicBrainz Web Service (`ws/2`, proxied via `/api/catalog` in Vite dev/preview), Cover Art Archive

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended) and `npm`
- A [Supabase](https://supabase.com/) project

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure the Supabase database

Open your Supabase project's **SQL Editor** and run the following SQL to create the `public.releases` table, `updated_at` trigger, row-level security policy, and table permissions:

```sql
create table if not exists public.releases (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  singers text,
  description text,
  type text not null default 'Single',
  cover_image text,
  release_date date not null,
  published_at date,
  status text not null default 'Draft',
  platforms text[] not null default '{}',
  links text[] not null default '{}',
  notes text,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists releases_set_updated_at on public.releases;
create trigger releases_set_updated_at
  before update on public.releases
  for each row execute function public.set_updated_at();

alter table public.releases enable row level security;

create policy "Allow public access to releases"
  on public.releases
  for all
  to anon, authenticated
  using (true)
  with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.releases to anon, authenticated;
```

### 3. Add environment variables

Create a `.env.local` (git-ignored) or `.env` file in the project root with your Supabase credentials from **Project Settings → API Keys**:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
```

> `VITE_SUPABASE_ANON_KEY` is also supported as a fallback if your project uses legacy anon keys. Never put your database password or `service_role` secret key in `VITE_*` variables.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite in your browser.

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with HMR and `/api/catalog` proxy |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the codebase |

## Project Structure

```text
├── public/
│   └── moon-devs-logo.png
├── src/
│   ├── components/
│   │   ├── CoverImage.tsx
│   │   ├── DeleteModal.tsx
│   │   ├── DetailsModal.tsx
│   │   ├── EmptyState.tsx
│   │   ├── ExternalCatalogModal.tsx
│   │   ├── Header.tsx
│   │   ├── Modal.tsx
│   │   ├── ReleaseActionsMenu.tsx
│   │   ├── ReleaseCard.tsx
│   │   ├── ReleaseForm.tsx
│   │   ├── ReleaseListRow.tsx
│   │   ├── SlowApiLoader.tsx
│   │   ├── StatsCards.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── Toolbar.tsx
│   │   └── UpcomingBoard.tsx
│   ├── lib/
│   │   ├── dateUtils.ts
│   │   ├── externalCatalog.ts
│   │   ├── supabaseClient.ts
│   │   ├── types.ts
│   │   └── useReleases.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── tailwind.config.js
├── postcss.config.js
└── vite.config.ts
```
