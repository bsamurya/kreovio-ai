# Kreovio.ai — Project Master Record

Last updated: 20 December 2026

## Repository
- GitHub: https://github.com/bsamurya/kreovio-ai
- Default branch: `main` (kept unchanged)
- Active development branch: `foundation/mvp`
- Existing repository files were preserved. New foundation files are being added on the development branch.

## Product goal
Build a public, affordable AI video-creation platform:
1. Script-to-video with original scene generation, voiceover, music/SFX, captions and editing.
2. Original-video repurposing from user-owned or authorized source material.
3. Exports for common social formats (16:9, 9:16, 1:1).
4. Copyright-aware workflows using original or properly licensed assets.

## Current foundation
- Next.js App Router + React + TypeScript project scaffold.
- Initial responsive Kreovio studio UI.
- Script-to-scene planning API with validation, draft scene segmentation, duration estimates and style/format-aware visual direction briefs.
- Studio sends selected language, aspect ratio and visual style to the planner; scene cards show draft visual direction.
- Studio now calls the planning API and displays scene cards.
- Latest GitHub Actions run for the current branch passed all checks: production dependency audit, render-worker syntax, ESLint and Next.js production build.
- CI now checks production dependency vulnerabilities with `npm audit --omit=dev`.
- CSS, ESLint config and GitHub Actions Node 24 warning fixes each passed CI.
- Next.js and matching eslint-config-next are updated to 15.5.31. A root npm override to PostCSS ^8.5.35 resolves the production audit finding; the latest CI run confirms the production audit passes.
- Script input, example prompts, word count and character count.
- Language, aspect ratio and visual-style selectors.
- Private FFmpeg render worker, Dockerfile and server-to-worker token-authenticated render API endpoint added; worker syntax is included in CI checks.
- Render API is feature-gated and disabled by default until user authentication, rate limits and media providers are ready.
- Worker accepts pre-generated HTTPS media from allowlisted hosts, assembles scene images with voiceover audio, and adds a selectable subtitle track.
- Explicit UI notice that the Studio does not yet trigger rendering.

## Not implemented yet
- AI image/video generation and Hindi voiceover providers are not yet integrated; the FFmpeg compositor currently consumes pre-generated media URLs.
- CI verification of the latest worker/API and dependency changes is passing.
- Automated scene-to-media generation, scene transitions/motion, voiceover generation and provider orchestration.
- Text-to-speech and voice selection.
- Music/SFX generation and mixing.
- User accounts, projects database, storage and billing/usage limits.
- Authorized video URL ingestion and source-rights checks.
- Deployment and production monitoring.

## Next milestone: first complete Hindi-narrated MP4
Acceptance criteria:
- Generate a complete Hindi voiceover from the supplied script.
- Generate or select original/licensed visuals for every planned scene.
- Assemble narration, visuals and readable subtitles into one MP4.
- Provide a downloadable MP4 that plays in VLC and Windows Media Player.
- Verify the exported file with ffprobe and an actual playback test.

## Next engineering steps
1. Evaluate Hindi TTS options (IndicF5 / Indic-Speak and hosted alternatives), including license, access, compute and cost; do not make paid calls without approval.
2. Choose a legally usable visual-generation path and document its cost/compute requirements.
3. Build provider adapters and connect scene planning to generated media.
4. Add narration, subtitle timing and FFmpeg assembly, then produce the first complete MP4.
5. Add job status/progress and export/download UI.
6. Run an end-to-end playback test before expanding features or public beta.

## Launch target
The previously discussed target is 10 January 2027. This is an ambitious beta target, not a guarantee; launch readiness depends on a working and tested end-to-end render pipeline.

## Working rules
- Do not overwrite existing user files without inspecting them first.
- Do not commit secrets, API keys or credentials.
- Do not deploy publicly or spend paid credits without explicit approval.
- Prefer free/open-source options where quality and compute availability are practical; be transparent about unavoidable generation costs.
- Maintain this record as architecture, files, bugs and decisions change.


## Provider boundary and cost-estimation foundation (20 December 2026)
- Added `lib/providers/catalog.ts` with local-only gross list-price estimates for Google Cloud TTS Standard and fal.ai FLUX.2 [dev].
- Added `POST /api/estimate`; it validates estimate inputs and calculates indicative costs locally. It does not contact a provider.
- Added `lib/providers/paid-generation-guard.ts`; paid generation is deny-by-default and requires a server-side feature flag and approval token. A production-ready approval workflow still requires authenticated per-job approvals; a browser boolean must never authorize spending.
- Added provider integration notes in `lib/providers/README.md`.
- Replaced generic provider key placeholders in `.env.example` with explicit Google Cloud TTS and fal.ai placeholders. All values remain blank; paid generation and rendering remain disabled.
- No provider SDKs or live API adapters are connected yet. No API call, credit use, purchase or deployment occurred.
- Cost estimates are gross list-price assumptions, not a guaranteed invoice: free quota, account discounts, taxes, retries and provider price changes may alter the result. Re-verify prices and commercial terms before enabling a provider.
- Next: implement mocked provider adapter contracts and tests, then a secure authenticated per-job approval/usage system before any live provider call.


## Offline Hindi MP4 pipeline smoke test (20 December 2026)
- Added `worker/smoke-test.mjs`: creates two deterministic test frames, synthesizes Hindi speech with the offline eSpeak NG Hindi voice, adds Hindi subtitle cues, encodes an MP4 with FFmpeg, and verifies video/audio/subtitle streams and duration with ffprobe.
- CI installs FFmpeg and eSpeak NG, runs the smoke test, and uploads the generated MP4 as a short-lived GitHub Actions artifact (`kreovio-hindi-smoke-test`, 7-day retention).
- The worker Docker image now includes eSpeak NG for an offline baseline voice path.
- This validates the media assembly/export path without paid API calls. The test visuals are generated color-frame fixtures and eSpeak NG is a basic robotic offline voice; it does NOT validate production-quality AI visuals, natural Hindi narration, per-script scene generation, hosted downloads, or the complete Studio UI workflow.
- The smoke test must pass in GitHub Actions before claiming the offline MP4 pipeline is verified. Retrieve/play the artifact separately to complete playback verification.


## CI warning cleanup (20 December 2026)
- The successful smoke-test run emitted a GitHub Actions runtime warning because `actions/upload-artifact@v4` still targeted deprecated Node.js 20.
- Updated the workflow to `actions/upload-artifact@v6`, which runs on Node.js 24. Hosted runner version observed in the affected run was 2.338.2, above the action's documented 2.327.1 minimum.
- This is a maintenance warning, not a failed test. Confirm the warning is gone in the follow-up CI run.


## Provider contract test foundation (20 December 2026)
- Added dependency-free provider request/response contracts for Hindi narration and scene-image generation.
- Added strict input bounds, HTTPS-only asset URL validation, and allowed audio/image content-type checks.
- Added deterministic mock-only provider fixtures and Node's built-in test suite; tests make no network calls and cannot be mistaken for production media.
- Added `npm test` and wired provider contract tests into GitHub Actions.
- These are interface/validation tests only: no Google Cloud TTS or fal.ai live adapter has been connected, and no paid generation has occurred.


## Mock scene orchestration foundation (21 December 2026)
- Added `lib/providers/orchestration.mjs` to connect planned scene narration and visual briefs to injected narration/image provider adapters.
- Added tests for multi-scene orchestration, invalid scene counts, and missing adapters.
- The current mock provider set returns deliberately non-routable `.test` fixture URLs. The orchestration result is explicitly marked `preview-only` and `renderReady: false`; it cannot be mistaken for generated media or a playable MP4.
- Expanded `npm test` to run all provider test files.
- No live provider requests, paid credits, media downloads, deployment or public release were performed.
- Next: build secure job state/progress and storage boundaries, then add real provider adapters only after per-job approval and usage controls are ready.


## Video job lifecycle foundation (22 December 2026)
- Added a provider-independent job state contract with queued, planning, voice generation, visual generation, rendering, completed, failed and cancelled states.
- Job records carry an idempotency key, monotonic progress, safe error field, timestamps and a result reference for a completed MP4.
- Transition validation prevents skipped stages, progress rollback, invalid terminal-state restarts and completion without a result reference.
- Added offline tests for lifecycle, invalid transitions and completion/failure requirements.
- This is a state-machine contract only. It is not yet a persistent database queue, authenticated job API, background worker, media storage implementation or live provider integration. No paid provider calls were made.
- Next: connect persistent job storage and authenticated job endpoints, then implement approved provider adapters and private asset storage.
