import test from "node:test";
import assert from "node:assert/strict";
import { findJobByIdempotencyKey, getJobById, insertJob } from "./store.mjs";

test("job store refuses to run without server credentials", async () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  await assert.rejects(() => findJobByIdempotencyKey("key"), /not configured/);
  await assert.rejects(() => getJobById("id"), /not configured/);
  await assert.rejects(() => insertJob({}, {}), /not configured/);
  if (previousUrl !== undefined) process.env.SUPABASE_URL = previousUrl;
  if (previousKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = previousKey;
});
