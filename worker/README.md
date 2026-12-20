# Kreovio Render Worker

A private FFmpeg worker that assembles approved scene images, a generated voiceover track and scene-timed captions into an MP4.

## Endpoints

- `GET /health` — health check.
- `POST /render` — authenticated MP4 render. Returns `video/mp4`.

## Required environment

- `KREOVIO_RENDER_TOKEN` — long random secret shared only with the Kreovio API.
- `ALLOWED_MEDIA_HOSTS` — comma-separated exact HTTPS hostnames used by your trusted media storage/provider. The worker rejects all hosts not listed.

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

## Run locally

```bash
docker build -t kreovio-render-worker .
docker run --rm -p 8080:8080 \
  -e KREOVIO_RENDER_TOKEN="replace-with-a-long-random-secret" \
  -e ALLOWED_MEDIA_HOSTS="your-media-host.example" \
  kreovio-render-worker
```

The worker requires network access to the allowlisted media host. Do not expose it publicly without HTTPS termination, a strong token, host allowlisting, rate limiting and resource limits. It does not generate images or voiceover; those upstream providers must supply the media URLs first.
