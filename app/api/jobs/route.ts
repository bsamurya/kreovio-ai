import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createVideoJob } from "@/lib/jobs/job-state.mjs";
import { findJobByIdempotencyKey, insertJob } from "@/lib/jobs/store.mjs";

export const runtime = "nodejs";

function authorized(request: NextRequest) {
  const token = process.env.KREOVIO_JOBS_API_TOKEN;
  return Boolean(token && request.headers.get("authorization") === `Bearer ${token}`);
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const idempotencyKey = request.headers.get("idempotency-key");
  if (!idempotencyKey || idempotencyKey.length > 128) {
    return NextResponse.json({ error: "A valid Idempotency-Key header is required." }, { status: 400 });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Request body must be an object." }, { status: 400 });
  }
  const payload = body as Record<string, unknown>;
  if (typeof payload.script !== "string" || payload.script.trim().length < 30 || payload.script.length > 20_000) {
    return NextResponse.json({ error: "Script must contain 30–20,000 characters." }, { status: 400 });
  }
  if (!["hi", "en", "hinglish", "es", "fr"].includes(String(payload.language ?? "hi"))) {
    return NextResponse.json({ error: "Unsupported language." }, { status: 400 });
  }

  try {
    const existing = await findJobByIdempotencyKey(idempotencyKey);
    if (existing) return NextResponse.json({ job: existing, reused: true });
    const job = createVideoJob({ id: randomUUID(), idempotencyKey });
    const stored = await insertJob(job, {
      script: payload.script.trim(),
      language: payload.language ?? "hi",
      aspectRatio: payload.aspectRatio ?? "16:9",
      style: payload.style ?? "Cinematic"
    });
    return NextResponse.json({ job: stored, reused: false }, { status: 201 });
  } catch (error) {
    // A concurrent request may win the unique idempotency-key insert race.
    // Return that job rather than treating a legitimate retry as an outage.
    if (error instanceof Error && error.message.includes("(409)")) {
      try {
        const existing = await findJobByIdempotencyKey(idempotencyKey);
        if (existing) return NextResponse.json({ job: existing, reused: true });
      } catch {
        // Fall through to the generic storage error response.
      }
    }
    const message = error instanceof Error ? error.message : "Job storage unavailable.";
    return NextResponse.json({ error: message.includes("not configured") ? message : "Unable to create job." }, { status: 503 });
  }
}
