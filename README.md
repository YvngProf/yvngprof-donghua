# YvngProf Donghua

A web application for browsing Chinese animation (donghua), tracking weekly release schedules, managing a personal watchlist, and watching published episodes.

## Tech Stack

- React 19
- Vite 8
- React Router (`react-router-dom`)
- Tailwind CSS v4
- shadcn/ui primitives (Radix UI, `class-variance-authority`, `clsx`, `tailwind-merge`)
- Lucide Icons (`lucide-react`)
- Supabase (`@supabase/supabase-js`) for authentication, watchlist sync, and episode management
- AniList GraphQL API for series metadata and airing schedules

## Prerequisites

- Node.js (v20 or newer recommended)
- Yarn

## Getting Started

1. Install dependencies:

```bash
yarn install
```

2. Create a `.env` file from `.env.example` and fill in your values:

```bash
cp .env.example .env
```

3. Start the development server:

```bash
yarn dev
```

4. Build for production:

```bash
yarn build
```

5. Preview the production build locally:

```bash
yarn preview
```

## Environment Variables

Defined in `.env` and `.env.example`:

- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase public anon/publishable key
- `VITE_ANILIST_API_URL`: AniList GraphQL endpoint (`https://graphql.anilist.co`)

## Project Structure

```text
src/
  components/
    ui/            # Reusable shadcn/ui primitives (Button, Input, Badge, Select, Dialog)
    AdminModal.jsx
    Footer.jsx
    Header.jsx
    MediaCard.jsx
    MobileTabs.jsx
    SeriesModal.jsx
  context/
    AppContext.jsx # Auth, watchlist, history, and Supabase CMS state
  hooks/
    useTheme.js
  images/
    og.png
  lib/
    anilist.js     # AniList GraphQL client and embed helpers
    config.js      # Environment-backed configuration and filter constants
    supabase.js    # Supabase client initialization
    utils.js       # Tailwind class merging helper
  pages/
    AboutPage.jsx
    DiscoverPage.jsx
    DonghuaPage.jsx
    HomePage.jsx
    LoginPage.jsx
    MyListPage.jsx
    NotFoundPage.jsx
    SchedulePage.jsx
    SignupPage.jsx
    WatchPage.jsx
  App.jsx          # Route definitions and layout shell
  index.css        # Theme variables and Tailwind CSS entry
  main.jsx         # BrowserRouter and React root
```

## Routes

- `/` - Home (featured hero carousel, continue watching, Top 10, trending, recently updated, popular, new releases, upcoming)
- `/donghua` - Browse catalogue with sort tabs and infinite scroll
- `/discover` - Search and multi-filter discovery
- `/schedule` - Weekly release schedule in local time
- `/mylist` - Saved watchlist
- `/watch/:seriesId/:episodeNumber` - Episode player with multi-source switching
- `/login` - Account sign in
- `/signup` - Account registration
- `/about` - About, privacy policy, copyright, and contact information

## Deployment Notes

- Build command: `yarn build`
- Output directory: `dist`
- Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_ANILIST_API_URL` to your hosting provider's environment variables.
- Configure your static host to rewrite all unmatched routes to `index.html` for client-side routing (`BrowserRouter`).
- Add your production domain to Supabase Authentication URL Configuration (`Site URL` and `Redirect URLs`).
