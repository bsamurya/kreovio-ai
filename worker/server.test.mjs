import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";

const workers = [];

async function freePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function startWorker(extraEnv = {}) {
  const port = await freePort();
  const child = spawn(process.execPath, ["worker/server.mjs"], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port), KREOVIO_RENDER_TOKEN: "test-token", ...extraEnv },
    stdio: ["ignore", "pipe", "pipe"]
  });
  workers.push(child);
  let logs = "";
  child.stdout.on("data", (chunk) => { logs += chunk.toString(); });
  child.stderr.on("data", (chunk) => { logs += chunk.toString(); });

  const baseUrl = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Render worker exited early: ${logs}`);
    try {
      await fetch(`${baseUrl}/health`);
      return { baseUrl, child };
    } catch {
      await delay(100);
    }
  }
  child.kill("SIGKILL");
  throw new Error(`Render worker did not start: ${logs}`);
}

afterEach(() => {
  for (const child of workers.splice(0)) {
    if (child.exitCode === null) child.kill("SIGTERM");
  }
});

test("health is not ready when media allowlist is missing", async () => {
  const { baseUrl } = await startWorker({ ALLOWED_MEDIA_HOSTS: "" });
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    ok: false,
    service: "kreovio-render-worker",
    ready: false,
    renderInProgress: false
  });
});

test("health is ready only with token and media allowlist configured", async () => {
  const { baseUrl } = await startWorker({ ALLOWED_MEDIA_HOSTS: "assets.example.com" });
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.ready, true);
});

test("render endpoint rejects missing or incorrect bearer token", async () => {
  const { baseUrl } = await startWorker({ ALLOWED_MEDIA_HOSTS: "assets.example.com" });
  const response = await fetch(`${baseUrl}/render`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ scenes: [] })
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Unauthorized." });
});

test("unknown routes return 404", async () => {
  const { baseUrl } = await startWorker({ ALLOWED_MEDIA_HOSTS: "assets.example.com" });
  const response = await fetch(`${baseUrl}/not-a-route`);
  assert.equal(response.status, 404);
});

test("authorized render requests reject malformed JSON without invoking FFmpeg", async () => {
  const { baseUrl } = await startWorker({ ALLOWED_MEDIA_HOSTS: "assets.example.com" });
  const response = await fetch(`${baseUrl}/render`, {
    method: "POST",
    headers: {
      authorization: "Bearer test-token",
      "content-type": "application/json"
    },
    body: "{invalid-json"
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Invalid JSON body." });
});

test("authorized render requests reject invalid media URLs before rendering", async () => {
  const { baseUrl } = await startWorker({ ALLOWED_MEDIA_HOSTS: "assets.example.com" });
  const response = await fetch(`${baseUrl}/render`, {
    method: "POST",
    headers: {
      authorization: "Bearer test-token",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      format: "16:9",
      voiceoverUrl: "http://assets.example.com/voice.mp3",
      scenes: [{ imageUrl: "https://assets.example.com/scene.jpg", narration: "नमस्ते", durationSeconds: 5 }]
    })
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "A valid HTTPS voiceover audio URL is required." });
});

test("authorized render requests reject empty narration before rendering", async () => {
  const { baseUrl } = await startWorker({ ALLOWED_MEDIA_HOSTS: "assets.example.com" });
  const response = await fetch(`${baseUrl}/render`, {
    method: "POST",
    headers: {
      authorization: "Bearer test-token",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      format: "16:9",
      voiceoverUrl: "https://assets.example.com/voice.mp3",
      scenes: [{ imageUrl: "https://assets.example.com/scene.jpg", narration: " ", durationSeconds: 5 }]
    })
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Scene 1 narration must contain 1–5000 characters." });
});
