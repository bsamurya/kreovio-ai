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
- Script-to-scene planning API with validation, draft scene segmentation and duration estimates.
- Studio now calls the planning API and displays scene cards.
- GitHub Actions CI workflow added for lint and production build; a run has not yet been observed.
- Script input, example prompts, word count and character count.
- Language, aspect ratio and visual-style selectors.
- Explicit UI notice that rendering is not connected yet.

## Not implemented yet
- Actual AI video generation/rendering (not yet integrated).
- Automated build result is not yet confirmed; GitHub Actions workflow run has not appeared in the connector check.
- Scene planning and video stitching.
- Text-to-speech and voice selection.
- Music/SFX and subtitle generation.
- User accounts, projects database, storage and billing/usage limits.
- Authorized video URL ingestion and source-rights checks.
- Deployment and production monitoring.

## Next engineering steps
1. Run install, lint and production build; fix any errors.
2. Select and test a realistic video generation provider/model and cost/latency.
3. Implement script-to-scene planning API and provider adapter.
4. Add voice generation, subtitles, asset storage and FFmpeg assembly.
5. Add job status/progress, export/download, then authentication and persistence.
6. Test end-to-end before public beta.

## Launch target
The previously discussed target is 10 January 2027. This is an ambitious beta target, not a guarantee; launch readiness depends on a working and tested end-to-end render pipeline.

## Working rules
- Do not overwrite existing user files without inspecting them first.
- Do not commit secrets, API keys or credentials.
- Do not deploy publicly or spend paid credits without explicit approval.
- Prefer free/open-source options where quality and compute availability are practical; be transparent about unavoidable generation costs.
- Maintain this record as architecture, files, bugs and decisions change.
