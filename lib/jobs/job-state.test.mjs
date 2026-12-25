import test from "node:test";
import assert from "node:assert/strict";
import { createVideoJob, transitionVideoJob } from "./job-state.mjs";

test("creates a queued job with stable idempotency key", () => {
  const job = createVideoJob({ id: "job-1", idempotencyKey: "key-1" }, "2026-12-22T00:00:00.000Z");
  assert.equal(job.status, "queued");
  assert.equal(job.progress, 0);
  assert.equal(job.idempotencyKey, "key-1");
});

test("allows the complete lifecycle and records the downloadable result reference", () => {
  let job = createVideoJob({ id: "job-2", idempotencyKey: "key-2" });
  for (const status of ["planning", "generating_voice", "generating_visuals", "rendering"]) {
    job = transitionVideoJob(job, status, { progress: Math.min(90, job.progress + 20) });
  }
  job = transitionVideoJob(job, "completed", { progress: 100, result: "private://videos/job-2.mp4" });
  assert.equal(job.progress, 100);
  assert.equal(job.result, "private://videos/job-2.mp4");
});

test("rejects skipped stages and decreasing progress", () => {
  const job = createVideoJob({ id: "job-3", idempotencyKey: "key-3" });
  assert.throws(() => transitionVideoJob(job, "rendering"), /Invalid job transition/);
  const planning = transitionVideoJob(job, "planning", { progress: 30 });
  assert.throws(() => transitionVideoJob(planning, "generating_voice", { progress: 20 }), /never decreases/);
});

test("requires an error for failed jobs and a result for completed jobs", () => {
  const job = createVideoJob({ id: "job-4", idempotencyKey: "key-4" });
  assert.throws(() => transitionVideoJob(job, "failed"), /requires a safe error/);
  assert.throws(() => transitionVideoJob(job, "completed", { progress: 100 }), /Invalid job transition/);
});

test("terminal jobs cannot be restarted", () => {
  const job = createVideoJob({ id: "job-5", idempotencyKey: "key-5" });
  const failed = transitionVideoJob(job, "failed", { error: "Provider unavailable" });
  assert.throws(() => transitionVideoJob(failed, "planning"), /Invalid job transition/);
});
