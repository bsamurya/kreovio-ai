export const JOB_STAGES = Object.freeze([
  "queued",
  "planning",
  "generating_voice",
  "generating_visuals",
  "rendering",
  "completed"
]);

const transitions = {
  queued: ["planning", "failed", "cancelled"],
  planning: ["generating_voice", "failed", "cancelled"],
  generating_voice: ["generating_visuals", "failed", "cancelled"],
  generating_visuals: ["rendering", "failed", "cancelled"],
  rendering: ["completed", "failed", "cancelled"],
  completed: [],
  failed: [],
  cancelled: []
};

export function createVideoJob(input, now = new Date().toISOString()) {
  if (!input || typeof input.id !== "string" || !input.id.trim()) {
    throw new TypeError("A non-empty job id is required.");
  }
  if (typeof input.idempotencyKey !== "string" || !input.idempotencyKey.trim()) {
    throw new TypeError("An idempotency key is required.");
  }
  return {
    id: input.id,
    idempotencyKey: input.idempotencyKey,
    status: "queued",
    progress: 0,
    stage: "Waiting to start",
    error: null,
    result: null,
    createdAt: now,
    updatedAt: now
  };
}

export function transitionVideoJob(job, nextStatus, patch = {}, now = new Date().toISOString()) {
  if (!job || !transitions[job.status]) throw new TypeError("Invalid video job.");
  if (!transitions[job.status].includes(nextStatus)) {
    throw new Error(`Invalid job transition: ${job.status} -> ${nextStatus}`);
  }
  const progress = patch.progress ?? (nextStatus === "completed" ? 100 : job.progress);
  if (!Number.isInteger(progress) || progress < job.progress || progress > 100) {
    throw new RangeError("Job progress must be an integer that never decreases or exceeds 100.");
  }
  if (nextStatus === "completed" && (progress !== 100 || typeof patch.result !== "string" || !patch.result.trim())) {
    throw new Error("A completed job requires 100% progress and a result reference.");
  }
  if (nextStatus === "failed" && (typeof patch.error !== "string" || !patch.error.trim())) {
    throw new Error("A failed job requires a safe error message.");
  }
  return {
    ...job,
    status: nextStatus,
    progress,
    stage: typeof patch.stage === "string" ? patch.stage : nextStatus,
    error: nextStatus === "failed" ? patch.error : null,
    result: nextStatus === "completed" ? patch.result : null,
    updatedAt: now
  };
}
