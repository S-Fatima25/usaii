# Relief Radar

Food relief signal monitor and benefits navigator for East Africa. Relief Radar ingests food relief program announcements from social media, NGO websites, government portals, and RSS feeds, then matches individuals and families against a live database of programs they may be eligible for.

The application provides a structured conversational intake for users, a 3D globe dashboard for monitoring relief signals in real time, and an analytics suite for understanding relief coverage patterns.

## Features

- 3D globe view showing real-time relief signals and ingested programs across East Africa, rendered with MapLibre GL and CARTO dark-matter tiles
- Program ingestion pipeline that streams discoveries live via SSE, with instant geocoding and map popups for new programs
- Benefits navigator with structured eligibility questions and next-step guidance
- Analytics dashboard with classification breakdowns, urgency distribution, and keyword trends
- Dark-themed UI optimized for operational monitoring

## Getting started

```
npm install
npm run dev
```

The development server starts at `http://localhost:5173`.

To create a production build:

```
npm run build
npm run preview
```

## Project structure

```
src/
  components/
    map/          MapLibre GL globe with relief posts and program layers
    feed/         Live signal feed with classification badges
    analytics/    Charts and stats components
    navigator/    Benefits eligibility navigator
    layout/       Sidebar, top bar, layout shell
    shared/       Reusable UI components
  pages/          Route-level pages (Dashboard, Analytics, Navigator, Settings)
  store/          Zustand state management
  hooks/          Data hooks and live feed
  lib/            Utilities, filters, geocoding
  types/          TypeScript types
```

## Tech stack

- React 19 with TypeScript
- Vite 7 for build and dev server
- MapLibre GL 5 for 3D globe rendering
- Zustand for state management
- Recharts for analytics charts
- Tailwind CSS 4 for styling
- Framer Motion for animations
