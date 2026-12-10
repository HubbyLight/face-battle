# Face Battle

1v1 facial expression battle. Copy the face, the crowd votes, AI judges.

## How it works

1. You get a cartoon face to copy and are matched with an opponent. If nobody joins within 10s, you face the creator's selfie instead.
2. Both players count down from one shared start time, snap a selfie at 5s, and the photos are revealed at 8s for 5 seconds of crowd voting.
3. At 13s Claude scores each copy part by part and calls the winner like a sports caster. Ratings then move based on the crowd vote.

## Supabase usage

All client reads and writes go through `lib/api.ts`, using the client in `lib/supabase.ts`.

| Feature | What it does | Where |
| --- | --- | --- |
| Auth | Anonymous sign-in on the first action (battle, solo, or vote), not on page load | `lib/api.ts` → `ensurePlayer`, `getMe`; enabled in `supabase/config.jsonc` |
| Database | 4 tables, all with RLS: `players`, `expressions` (8 faces), `battles`, `votes` | Schema and policies: `supabase/migrations/20261210080000_init.sql`. Reads and writes: `lib/api.ts` (`findMatch`, `startVsCreator`, `startSolo`, `castVote`, `listRecentBattles`, `getCreatorRecord`, …) |
| Storage | 2 public-read buckets: `selfies` (battle photos) and `expressions` (creator selfies) | Buckets: `supabase/migrations/20261210080000_init.sql`. Uploads: `lib/api.ts` → `uploadSelfie`, `scripts/upload-creator.ts` |
| Edge Functions | `judge` sends the reference face and both selfies to Claude (`claude-haiku-5-5`), saves the verdict, tallies votes, and updates ratings | `supabase/functions/judge/index.ts`; called from `lib/api.ts` → `judgeBattle` |
| Realtime | Broadcast on `battle:{id}` (`matched`, `selfie`, `vote`, `reaction`, `result`) and on `lobby` (`battle_started`). Presence on `lobby` for the live viewer count | `lib/api.ts` → `subscribeBattle`, `sendReaction`, `subscribeBattleStarted`, `subscribeLiveCount` |

Screens (`app/`, `components/`) only call `lib/api.ts`.

Built in 90 minutes at Supabase Builder Day Seoul.
