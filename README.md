# Kreovio.ai

Kreovio.ai is an early-stage script-to-video platform focused on multilingual narration, scene planning and social-video exports.

## Current status

- Next.js + React + TypeScript studio UI.
- Rule-based script scene planner with language, aspect ratio and visual-style settings.
- Private FFmpeg worker that assembles pre-generated scene images, a voiceover audio track and selectable subtitles into MP4.
- Render worker is isolated in Docker and accessed through a token-protected Next.js API route.
- AI image/video generation and text-to-speech providers are not connected yet. The current app does not claim to render a finished AI video from a script.

## Development

Requirements: Node.js 24 and npm.

```bash
npm install
npm run lint
npm run build
npm run dev
```

## Render worker

See [worker/README.md](worker/README.md) for Docker setup, required environment variables, media allowlisting and the render request schema.

The worker needs:
- `KREOVIO_RENDER_TOKEN`
- `KREOVIO_RENDER_ENABLED=true` only after authentication, rate limits and provider integrations are ready (default is `false`).
- `ALLOWED_MEDIA_HOSTS` (exact HTTPS hostnames for trusted media storage)

The Next.js API additionally needs:
- `KREOVIO_RENDER_WORKER_URL`
- `KREOVIO_RENDER_TOKEN`

Copy `.env.example` to `.env.local` for local development. Never commit real credentials.

## Project record

See [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) for the development log, launch target, known gaps and next steps.

## Safety and release rules

- Use only original or properly licensed media.
- Never commit API keys or credentials.
- Do not spend paid generation credits or deploy publicly without explicit project-owner approval.
- Do not merge the development branch into `main` until end-to-end testing is complete.
