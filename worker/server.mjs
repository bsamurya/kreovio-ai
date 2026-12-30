import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateRenderRequest } from "./request-validation.mjs";

const PORT = Number(process.env.PORT || 8080);
const TOKEN = process.env.KREOVIO_RENDER_TOKEN || "";
const ALLOWED_HOSTS = new Set(
  (process.env.ALLOWED_MEDIA_HOSTS || "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean)
);
const MAX_BODY_BYTES = 256 * 1024;
const MAX_MEDIA_BYTES = 25 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 250 * 1024 * 1024;
const MAX_SCENES = 12;
let renderInProgress = false;

function sendJson(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Request body is too large."));
        req.destroy();
        return;
      }
      body += chunk.toString("utf8");
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body)); } catch { reject(new Error("Invalid JSON body.")); }
    });
    req.on("error", reject);
  });
}

function mediaUrl(value, expectedKind) {
  let url;
  try { url = new URL(value); } catch { throw new Error("Invalid media URL."); }
  if (url.protocol !== "https:") throw new Error("Media URLs must use HTTPS.");
  if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error("Media URL host is not on the render worker allowlist.");
  }
  if (url.username || url.password) throw new Error("Credentials in media URLs are not allowed.");
  return { url, expectedKind };
}

async function downloadMedia(value, expectedKind, targetPath) {
  const { url } = mediaUrl(value, expectedKind);
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Could not download media (HTTP ${response.status}).`);
  const contentType = (response.headers.get("content-type") || "").split(";")[0].toLowerCase();
  const allowed = expectedKind === "image"
    ? ["image/jpeg", "image/png", "image/webp"]
    : ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/aac", "audio/mp4", "audio/ogg"];
  if (!allowed.includes(contentType)) throw new Error(`Unsupported ${expectedKind} media type: ${contentType || "unknown"}.`);
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared > MAX_MEDIA_BYTES) throw new Error("Media file exceeds the 25 MB limit.");
  const chunks = [];
  let downloaded = 0;
  for await (const chunk of response.body) {
    downloaded += chunk.length;
    if (downloaded > MAX_MEDIA_BYTES) throw new Error("Media file exceeds the 25 MB limit.");
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (!bytes.length) throw new Error("Media file is empty.");
  const extensions = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/aac": ".aac",
    "audio/mp4": ".m4a",
    "audio/ogg": ".ogg"
  };
  const finalPath = targetPath + extensions[contentType];
  await writeFile(finalPath, bytes);
  return finalPath;
}

function timestamp(seconds) {
  const millis = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(millis / 3600000);
  const minutes = Math.floor((millis % 3600000) / 60000);
  const secs = Math.floor((millis % 60000) / 1000);
  const ms = millis % 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

function makeSrt(scenes) {
  let cursor = 0;
  return scenes.map((scene, index) => {
    const start = cursor;
    cursor += scene.durationSeconds;
    const narration = scene.narration.trim().replace(/\s+/g, " ");
    return `${index + 1}\n${timestamp(start)} --> ${timestamp(cursor)}\n${narration}\n`;
  }).join("\n");
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 180000);
    child.stderr.on("data", (chunk) => { stderr = (stderr + chunk.toString()).slice(-12000); });
    child.on("error", (error) => { clearTimeout(timer); reject(error); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg failed (code ${code}): ${stderr.slice(-3000)}`));
    });
  });
}

async function render(payload) {
  if (!payload || !Array.isArray(payload.scenes) || payload.scenes.length < 1 || payload.scenes.length > MAX_SCENES) {
    throw new Error(`Provide between 1 and ${MAX_SCENES} scenes.`);
  }
  if (typeof payload.voiceoverUrl !== "string") throw new Error("A voiceover audio URL is required.");
  const format = payload.format || "16:9";
  const dimensions = { "16:9": [1920, 1080], "9:16": [1080, 1920], "1:1": [1080, 1080] };
  if (!dimensions[format]) throw new Error("Unsupported video format.");
  let totalDuration = 0;
  for (const scene of payload.scenes) {
    if (typeof scene.imageUrl !== "string" || typeof scene.narration !== "string") throw new Error("Each scene needs an image URL and narration.");
    if (!Number.isFinite(scene.durationSeconds) || scene.durationSeconds < 2 || scene.durationSeconds > 30) throw new Error("Scene duration must be between 2 and 30 seconds.");
    totalDuration += scene.durationSeconds;
  }
  if (totalDuration > 180) throw new Error("A render is limited to 180 seconds.");

  const dir = await mkdtemp(join(tmpdir(), "kreovio-render-"));
  try {
    const imagePaths = [];
    for (let i = 0; i < payload.scenes.length; i += 1) {
      const path = await downloadMedia(payload.scenes[i].imageUrl, "image", join(dir, `scene-${i}`));
      imagePaths.push(path);
    }
    const audioPath = await downloadMedia(payload.voiceoverUrl, "audio", join(dir, "voiceover"));
    const srtPath = join(dir, "captions.srt");
    await writeFile(srtPath, makeSrt(payload.scenes), "utf8");

    const [width, height] = dimensions[format];
    const args = ["-hide_banner", "-loglevel", "error", "-y"];
    for (let i = 0; i < imagePaths.length; i += 1) {
      args.push("-loop", "1", "-framerate", "30", "-t", String(payload.scenes[i].durationSeconds), "-i", imagePaths[i]);
    }
    const audioIndex = imagePaths.length;
    args.push("-i", audioPath);
    const subtitleIndex = audioIndex + 1;
    args.push("-i", srtPath);

    const filters = [];
    for (let i = 0; i < imagePaths.length; i += 1) {
      filters.push(`[${i}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p[v${i}]`);
    }
    const inputs = imagePaths.map((_, i) => `[v${i}]`).join("");
    filters.push(`${inputs}concat=n=${imagePaths.length}:v=1:a=0[vout]`);
    filters.push(`[${audioIndex}:a]aresample=48000,apad,atrim=0:${totalDuration}[aout]`);
    args.push(
      "-filter_complex", filters.join(";"),
      "-map", "[vout]", "-map", "[aout]", "-map", `${subtitleIndex}:s:0`,
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
      "-c:a", "aac", "-b:a", "192k", "-c:s", "mov_text",
      "-t", String(totalDuration), "-movflags", "+faststart",
      join(dir, "kreovio-output.mp4")
    );
    const outputPath = join(dir, "kreovio-output.mp4");
    args[args.length - 1] = outputPath;
    await runFfmpeg(args);
    const output = await readFile(outputPath);
    if (!output.length || output.length > MAX_OUTPUT_BYTES) throw new Error("Rendered video is empty or exceeds the 250 MB limit.");
    return output;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const server = createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    const ready = Boolean(TOKEN && ALLOWED_HOSTS.size > 0);
    return sendJson(res, ready ? 200 : 503, {
      ok: ready,
      service: "kreovio-render-worker",
      ready,
      renderInProgress
    });
  }
  if (req.method !== "POST" || req.url !== "/render") return sendJson(res, 404, { error: "Not found." });
  if (!TOKEN || req.headers.authorization !== `Bearer ${TOKEN}`) return sendJson(res, 401, { error: "Unauthorized." });
  if (renderInProgress) return sendJson(res, 429, { error: "The render worker is busy. Please retry shortly." });
  renderInProgress = true;
  try {
    const payload = await readJson(req);
    const validationError = validateRenderRequest(payload);
    if (validationError) return sendJson(res, 400, { error: validationError });
    const video = await render(payload);
    res.writeHead(200, {
      "content-type": "video/mp4",
      "content-length": video.length,
      "content-disposition": 'attachment; filename="kreovio-video.mp4"',
      "cache-control": "no-store"
    });
    res.end(video);
  } catch (error) {
    sendJson(res, 400, { error: error instanceof Error ? error.message : "Render failed." });
  } finally {
    renderInProgress = false;
  }
});

server.listen(PORT, "0.0.0.0", () => {
  process.stdout.write(`Kreovio render worker listening on ${PORT}\n`);
});
