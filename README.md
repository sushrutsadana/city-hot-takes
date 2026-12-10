# City Hot Takes

One local debate a day in every city. Scan, vote, defend your pick in one sentence, and privately swap handles with the people you clicked with.

Cities so far: Toronto, Montreal, Vancouver, New York, San Francisco, London. Each has its own link (`/toronto`, `/london`, ...), its own daily question, and its own room.

Built solo in 90 minutes at Supabase Builder Day Toronto, 10 December 2026.

## How it works

1. **Vote.** Open your city's link or scan its QR code. No sign-up: each phone gets a Supabase anonymous guest account behind the scenes. One vote per guest per question; a reload keeps it.
2. **Debate.** Voters land in one shared room with a pseudonym and a badge for their pick, and messages arrive live.
3. **Be in touch.** Tap someone privately. Nobody is told about a one-way tap. If they tap you back, you each see the other's chosen Instagram, LinkedIn or X handle on the Matches tab, never in the room.
4. **New question daily at noon, local time.** Each city has a timezone, and its questions are seeded with timezone-aware `opens_at` values; the app serves the city's latest question that has opened. No cron, no admin UI.

## Supabase

- **Auth:** anonymous sign-in.
- **Postgres:** tables, row-level security, and `security definer` functions for every write and every shared read.
- **Realtime:** live messages, on the `messages` table only.

Privacy is enforced in the database, not the UI:

- Raw votes, taps and other people's profiles are unreadable by clients. Tallies, room badges and matches come from server functions.
- `tap()` rejects self-taps and guests outside your room, and caps taps at 10 per person per local day.
- `get_matches()` returns a handle only when both people tapped each other and the owner consented to share it.
- Messages are limited to 280 characters, voters only, posted as yourself, and rendered as plain text.

Schema, policies, functions and seed data: [`supabase/migrations/20261210170000_init.sql`](supabase/migrations/20261210170000_init.sql).

## Run locally

```sh
cp .env.example .env   # add your Supabase project URL and publishable key
npm install
npm run dev
```

Run the migration in the Supabase SQL Editor and turn on anonymous sign-ins under Authentication. To add a city, insert a row into `cities` and seed its `questions`.

## Stack

React + Vite + TypeScript, `@supabase/supabase-js`, hosted on Vercel.
