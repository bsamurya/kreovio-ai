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
- GitHub Actions lint and production build passed after the Next.js security update and Scene Planner V2.
- CSS, ESLint config and GitHub Actions Node 24 warning fixes each passed CI.
- Next.js and matching eslint-config-next updated to 15.5.31 for December 2026 security fixes; CI verification is pending.
- Script input, example prompts, word count and character count.
- Language, aspect ratio and visual-style selectors.
- Explicit UI notice that rendering is not connected yet.

## Not implemented yet
- AI image/video generation and Hindi voiceover providers are not yet integrated; the FFmpeg compositor currently consumes pre-generated media URLs.
- FFmpeg render worker, Dockerfile and private render API have been added; CI verification is pending.
- Automated scene-to-media generation, scene transitions/motion, voiceover generation and provider orchestration.
- Text-to-speech and voice selection.
- Music/SFX and subtitle generation.
- User accounts, projects database, storage and billing/usage limits.
- Authorized video URL ingestion and source-rights checks.
- Deployment and production monitoring.

## Next engineering steps
1. Complete CI verification of the render worker, render API and patched dependencies.
2. Select and integrate licensed image/video and Hindi TTS providers without spending paid credits before approval.
3. Test end-to-end MP4 rendering with approved image/audio assets and verify output playback.
4. Implement provider adapters and connect scene planning to generated media.
5. Add voice generation, subtitles, asset storage and FFmpeg assembly.
6. Add job status/progress, export/download, then authentication and persistence.
7. Test end-to-end before public beta.

## Launch target
The previously discussed target is 10 January 2027. This is an ambitious beta target, not a guarantee; launch readiness depends on a working and tested end-to-end render pipeline.

## Working rules
- Do not overwrite existing user files without inspecting them first.
- Do not commit secrets, API keys or credentials.
- Do not deploy publicly or spend paid credits without explicit approval.
- Prefer free/open-source options where quality and compute availability are practical; be transparent about unavoidable generation costs.
- Maintain this record as architecture, files, bugs and decisions change.
