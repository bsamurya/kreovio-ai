export const runtime = "nodejs";
export const maxDuration = 240;

type RenderScene = {
  imageUrl: string;
  narration: string;
  durationSeconds: number;
};

type RenderRequest = {
  format?: "16:9" | "9:16" | "1:1";
  voiceoverUrl: string;
  scenes: RenderScene[];
};

export async function POST(request: Request) {
  const workerUrl = process.env.KREOVIO_RENDER_WORKER_URL;
  const workerToken = process.env.KREOVIO_RENDER_TOKEN;

  if (process.env.KREOVIO_RENDER_ENABLED !== "true" || !workerUrl || !workerToken) {
    return Response.json(
      { error: "Video rendering is not configured yet. Connect the private render worker first." },
      { status: 503 }
    );
  }

  let payload: RenderRequest;
  try {
    payload = (await request.json()) as RenderRequest;
  } catch {
    return Response.json({ error: "Invalid JSON request." }, { status: 400 });
  }

  if (!payload || !Array.isArray(payload.scenes) || payload.scenes.length < 1 || payload.scenes.length > 12) {
    return Response.json({ error: "Provide between 1 and 12 scenes." }, { status: 400 });
  }

  if (typeof payload.voiceoverUrl !== "string" || !payload.voiceoverUrl.trim()) {
    return Response.json({ error: "A voiceover audio URL is required." }, { status: 400 });
  }

  const format = payload.format ?? "16:9";
  if (!["16:9", "9:16", "1:1"].includes(format)) {
    return Response.json({ error: "Unsupported video format." }, { status: 400 });
  }

  for (const scene of payload.scenes) {
    if (
      typeof scene.imageUrl !== "string" ||
      typeof scene.narration !== "string" ||
      !Number.isFinite(scene.durationSeconds) ||
      scene.durationSeconds < 2 ||
      scene.durationSeconds > 30
    ) {
      return Response.json(
        { error: "Each scene needs an image URL, narration and a duration between 2 and 30 seconds." },
        { status: 400 }
      );
    }
  }

  const totalDuration = payload.scenes.reduce((total, scene) => total + scene.durationSeconds, 0);
  if (totalDuration > 180) {
    return Response.json({ error: "A render is limited to 180 seconds." }, { status: 400 });
  }

  let endpoint: URL;
  try {
    endpoint = new URL("/render", workerUrl);
    if (endpoint.protocol !== "https:" && endpoint.hostname !== "localhost" && endpoint.hostname !== "127.0.0.1") {
      return Response.json({ error: "The render worker must use HTTPS." }, { status: 503 });
    }
  } catch {
    return Response.json({ error: "The render worker URL is invalid." }, { status: 503 });
  }

  try {
    const workerResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${workerToken}`
      },
      body: JSON.stringify({ ...payload, format }),
      cache: "no-store",
      signal: AbortSignal.timeout(220000)
    });

    if (!workerResponse.ok) {
      const error = (await workerResponse.json().catch(() => null)) as { error?: string } | null;
      return Response.json(
        { error: error?.error || "The render worker could not complete this video." },
        { status: workerResponse.status >= 500 ? 502 : workerResponse.status }
      );
    }

    const video = await workerResponse.arrayBuffer();
    return new Response(video, {
      status: 200,
      headers: {
        "content-type": "video/mp4",
        "content-disposition": 'attachment; filename="kreovio-video.mp4"',
        "cache-control": "no-store"
      }
    });
  } catch {
    return Response.json(
      { error: "The render worker timed out or could not be reached." },
      { status: 502 }
    );
  }
}
