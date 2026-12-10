# City Hot Takes — Build Plan

Supabase Builder Day Toronto, 10 Dec 2026. Build window 16:51–18:21 (UTC-5). Source: [PRD](PRD).

**Scope change during the build:** expanded from Toronto only to multiple cities (Toronto, Montreal, Vancouver, New York, San Francisco, London). This deliberately overrides the PRD's "skip other cities". Each city has its own timezone, its own noon question drop, its own room and its own link (`/toronto`). The bare URL shows a city picker. Taps are capped per local day of the city being debated.

**Second scope change:** a guest can change their pick while the question is open. It is still one vote per guest per question; the pick is updated in place. This relaxes the PRD's "vote once".

## Event rules that shape the build

- **Solo, built today.** New repo started after building begins.
- **Repo must be public.** Private repos are not accepted.
- **Commit and push often.** Submissions are auto-checked for commits from today; only 2–3 commits in 90 minutes is the most common reason a project gets flagged and hidden.
- **Must really use Supabase** (Database, Auth, Storage, Edge Functions or Realtime). We use Auth, Database and Realtime.
- **Submission needs:** live public URL (no localhost), public GitHub repo, the connected Supabase project.
- **One entry, not editable.** Delete and resubmit is allowed until minute 90, but votes reset to zero.
- **The platform records a preview video and takes title, description and icon from the page.** Set `<title>`, meta description and favicon before submitting.
- **Timeline:** minute 0–60 build, submit, vote (ranking hidden). Minute 60–90 leaderboard on screen. Minute 90 voting closes, top 3 pitch (3 min + 2 min questions).
- **What wins votes:** something people want to show a friend, that works, and is understood in a few seconds.

## Stack

- React + Vite + TypeScript, one page, mobile-first.
- `@supabase/supabase-js`: anonymous sign-in, Postgres with row-level security, Realtime on `messages`.
- Deploy on Vercel from the GitHub repo (auto-deploy on every push).
- Schema in `supabase/migrations/` so it is visible in the repo; apply through the Supabase SQL editor or `npx supabase db push`.

## Data model

| Table | Columns | Notes |
|---|---|---|
| `questions` | id, prompt, options (jsonb), opens_at (timestamptz) | Seeded. Active = latest with `opens_at <= now()`. |
| `votes` | question_id, user_id, option_id | Unique (question_id, user_id). No direct select for clients. |
| `messages` | id, question_id, user_id, body, created_at | Body ≤ 280 chars. Realtime enabled. |
| `connections` | question_id, from_user_id, to_user_id, created_at | Unique triple. No direct select for clients. |
| `profiles` | user_id, pseudonym, handle_type, handle, share_consent | Handle readable only by owner. |

## Security design

Clients never read `votes`, `connections` or other people's `profiles` rows directly. Everything shared goes through `security definer` functions:

- `get_active_question()` — latest question whose `opens_at` has passed.
- `cast_vote(question_id, option_id)` — checks question is active, option is valid, one vote per user.
- `get_tally(question_id)` — counts per option only.
- `get_room(question_id)` — voter-only; returns user_id, pseudonym and vote badge per participant. No handles.
- `tap(question_id, to_user_id)` — rejects self-taps and non-voters in that room; caps 10 taps per Toronto day.
- `get_matches(question_id)` — returns the other person's handle only where both tapped each other and both consented.

Row-level security:

- `messages` select and insert: only users who voted on that question; insert only as yourself.
- `profiles`: read and write own row only.
- `votes`, `connections`: no client select policy. Realtime is enabled on `messages` only, so taps never leak through a subscription.

## Build steps (commit and push after each)

| # | Window | Step | Done when |
|---|---|---|---|
| 1 | 0–10 | Scaffold Vite app, public repo, Supabase project, env vars, first deploy on Vercel | Live URL shows the app shell |
| 2 | 10–20 | Migration: tables, constraints, RLS, functions, seed TTC + shawarma questions | SQL applied; anonymous sign-in works |
| 3 | 20–35 | Question screen, vote, tally | Reload keeps the vote |
| 4 | 35–50 | Room: pseudonyms, vote badges, live messages, "Defend your pick in one sentence" prompt | Two browsers chat without refresh |
| 5 | 50–62 | Handle field with consent, "Be in touch" taps, private match view | One-way tap shows nothing; mutual tap reveals handles outside the room |
| 6 | 62–70 | Title, meta description, favicon, QR code for the live URL, polish | Page explains itself in a few seconds |
| 7 | 70–75 | **Submit** on the Toronto page | Entry is live |
| 8 | 75–90 | Two-phone test on mobile data, fixes (live link updates; preview does not) | PRD pass criteria met |

## Pass criteria (from the PRD)

1. TTC question is live with `opens_at` in the past.
2. Two phones vote for different lines, land in the same room, chat live. Reload keeps the vote.
3. Phone A taps "Be in touch": phone B sees no alert or handle. Phone B taps back: both see the other's demo handle, outside the room.

## Out of scope

Full profiles, DMs, push notifications, archives, extra rooms, other cities, cron, admin UI.
