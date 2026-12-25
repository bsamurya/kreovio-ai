# Kreovio.ai — Project Master Record

Last updated: 25 December 2026

## Repository
- GitHub: https://github.com/bsamurya/kreovio-ai
- Default branch: `main` (kept unchanged)
- Active development branch: `foundation/mvp`
- All current development remains isolated from production.

## Product goal
Build a public, affordable AI video-creation platform:
1. Script-to-video with original scene generation, voiceover, music/SFX, captions and editing.
2. Original-video repurposing from user-owned or authorized source material.
3. Exports for common social formats (16:9, 9:16, 1:1).
4. Copyright-aware workflows using original or properly licensed assets.

## Current foundation
- Next.js App Router + React + TypeScript project scaffold and responsive Kreovio Studio UI.
- Script-to-scene planning API with validation, draft scene segmentation, duration estimates and style/format-aware visual direction briefs.
- Private FFmpeg render worker and authenticated server-to-worker render API; render remains disabled by default.
- Provider contracts, mock orchestration, local cost estimator and paid-generation guard.
- Provider-independent video-job state machine with transition validation and tests.
- Vercel project framework corrected to Next.js and output directory reset to automatic detection. Latest private preview deployment reached READY on 24 December 2026.
- CI on 25 December passed dependency audit, offline Hindi MP4 smoke test, provider/job tests, lint and production build (workflow run 51740291537, commit `f13a12e`).

## Video job storage/API foundation (24 December 2026)
- Added a Supabase PostgREST-backed server-only job repository in `lib/jobs/store.mjs`.
- Added authenticated `POST /api/jobs` to create queued jobs, validate script/language, and reuse idempotency keys.
- Added authenticated `GET /api/jobs/[jobId]` to retrieve job status.
- Added `docs/video-jobs.sql` with the table schema and Row Level Security enabled; no client-side table policies are created.
- Added a storage configuration test and expanded `npm test` to include job tests.
- Fixed the job lifecycle test expectation after CI exposed an incorrect assertion; all CI steps passed on 25 December.
- Added handling for concurrent duplicate idempotency-key inserts so a request that loses the database unique-key race attempts to return the already-created job instead of reporting a generic outage.
- Required environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `KREOVIO_JOBS_API_TOKEN`. They are intentionally blank in `.env.example`; the service-role key must never be exposed to browsers.
- The database table and environment variables have NOT yet been configured in Vercel. Therefore persistent job endpoints are not yet operational in the hosted preview.
- No live AI provider calls, paid credits, or public deployment were made.

## Not implemented yet
- Real AI image/video generation and natural Hindi voiceover provider adapters.
- Background worker that advances jobs through planning, voice, visuals and rendering.
- Private generated-media storage and completed MP4 delivery.
- Studio UI integration for job creation/progress/download.
- User accounts, per-user authorization, quotas, billing/usage limits and operational monitoring.
- Music/SFX generation, scene motion/transitions and authorized video URL ingestion.

## Next engineering steps
1. Configure Supabase table and server-only environment variables for persistent job storage; this still requires the project owner to run the SQL and provide server-side credentials.
2. Add ownership/authentication and background processing before enabling public job creation.
3. Connect approved Hindi TTS and image-generation adapters; do not make paid calls without explicit approval.
4. Store generated assets privately, render MP4, and connect Studio progress/download UI.
5. Verify a real 60–90 second Hindi MP4 with ffprobe and actual playback before launch.

## First real Hindi MP4 acceptance criteria
- Complete Hindi narration from the supplied script.
- Original/licensed visuals for every planned scene.
- Readable subtitles and assembled MP4.
- Downloadable file verified in VLC and Windows Media Player.

## Launch target
10 January 2027 remains an ambitious beta target, not a guarantee. Launch only when the core end-to-end workflow is reliable.

## Working rules
- Keep development on `foundation/mvp`; do not merge to `main` without approval.
- Do not commit secrets or credentials.
- Do not deploy publicly or spend paid credits without explicit approval.
- Prefer free/open-source options where quality and compute are practical.
- Keep this record current and never mark untested features complete.
