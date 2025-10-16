# Popquiz Scorekeeping App (Astro + Vue 3 + Pinia + Tailwind + SQLite)

This project scaffolds a web-based pop quiz scorekeeping tool with live leaderboard.

- Framework: Astro (SSR via Node adapter)
- UI: Vue 3 islands + Tailwind CSS
- State: Pinia (scaffolded)
- Data: better-sqlite3 (local SQLite), schema in `src/lib/db.ts`

## Getting Started

1. Install deps
```
npm i
```

2. Initialize database (creates schema + seeds sample data)
```
npm run db:init
```

3. Run dev server
```
npm run dev
```

## Structure
- `src/pages/index.astro` — starter page wiring styles & Vue components
- `src/components/` — `TeamManagement.vue`, `ScoreInput.vue`, `LiveLeaderboard.vue`
- `src/stores/` — Pinia stores placeholders
- `src/pages/api/` — API route placeholders
- `src/lib/db.ts` — SQLite database setup and schema
- `.data/quiz.db` — Local SQLite database file (auto-created)

## Notes
- Socket.IO client placeholder is added in `LiveLeaderboard.vue`.
- API routes are stubs; wire them to Astro DB and broadcasting logic later.
