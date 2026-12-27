# Kreovio Render Worker

A private FFmpeg worker that assembles approved scene images, a generated voiceover track and scene-timed captions into an MP4.

## Endpoints

- `GET /health` — health check.
- `POST /render` — authenticated MP4 render. Returns `video/mp4`.

## Required environment

- `KREOVIO_RENDER_TOKEN` — long random secret shared only with the Kreovio API.
- `ALLOWED_MEDIA_HOSTS` — comma-separated exact HTTPS hostnames used by your trusted media storage/provider. The worker rejects all hosts not listed. The health endpoint reports not-ready until both required settings are present.

## Render request

```json
{
  "format": "16:9",
  "voiceoverUrl": "https://media.example.com/voiceover.mp3",
  "scenes": [
    {
      "imageUrl": "https://media.example.com/scene-01.jpg",
      "narration": "The first line of narration.",
      "durationSeconds": 5
    }
  ]
}
```

Supported formats: `16:9`, `9:16`, `1:1`. One to twelve scenes; each scene is 2–30 seconds; total video length is limited to 180 seconds. Images must be JPEG, PNG or WebP. Voiceover must be an accepted audio file (MP3, WAV, AAC, MP4 audio or OGG). Scene narration is included as a selectable MP4 subtitle track.

## Free preview deployment (Render)

The repository includes a root-level `render.yaml` Blueprint for a **free test web service**. It builds this Docker worker and asks you to supply the two required environment values in Render:

- `KREOVIO_RENDER_TOKEN` — use the same long random value later entered as `KREOVIO_RENDER_TOKEN` in Vercel Preview.
- `ALLOWED_MEDIA_HOSTS` — exact hostnames that will serve the scene images and voiceover.

The free Render service is internet-reachable over HTTPS (the render route is protected by the bearer token); it is **not** a private-network service. It has 512 MB RAM, spins down after 15 minutes idle, and may restart. Cold starts can take about a minute. Use it only for controlled preview testing, never production. A single render is allowed at a time to reduce memory pressure. Render's free tier has no persistent disk, which is acceptable because this worker returns the MP4 directly and deletes temporary files.

After deployment, set these Vercel **Preview** environment variables only:
- `KREOVIO_RENDER_ENABLED=true`
- `KREOVIO_RENDER_WORKER_URL=https://<your-render-service>.onrender.com`
- `KREOVIO_RENDER_TOKEN=<the-same-long-random-secret>`

Do not enable Production variables or deploy the app publicly. The worker does not create AI visuals or voiceover; it only assembles assets supplied by the Studio.

## Run locally

```bash
docker build -t kreovio-render-worker .
docker run --rm -p 8080:8080 \
  -e KREOVIO_RENDER_TOKEN="replace-with-a-long-random-secret" \
  -e ALLOWED_MEDIA_HOSTS="your-media-host.example" \
  kreovio-render-worker
```

The worker requires network access to the allowlisted media host. Do not expose it publicly without HTTPS termination, a strong token, host allowlisting, rate limiting and resource limits. It does not generate images or voiceover; those upstream providers must supply the media URLs first.
