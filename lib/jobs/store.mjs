const TABLE = "video_jobs";

function config() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Persistent job storage is not configured.");
  return { base: url.replace(/\/$/, ""), key };
}

async function request(path, init = {}) {
  const { base, key } = config();
  const response = await fetch(`${base}/rest/v1/${TABLE}${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...init.headers
    },
    cache: "no-store"
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Job storage request failed (${response.status}): ${detail.slice(0, 300)}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

export async function findJobByIdempotencyKey(key) {
  const rows = await request(`?idempotency_key=eq.${encodeURIComponent(key)}&select=*&limit=1`);
  return rows[0] ?? null;
}

export async function insertJob(job, payload) {
  const rows = await request("", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      id: job.id,
      idempotency_key: job.idempotencyKey,
      status: job.status,
      progress: job.progress,
      stage: job.stage,
      error: null,
      result: null,
      payload,
      created_at: job.createdAt,
      updated_at: job.updatedAt
    })
  });
  return rows[0];
}

export async function getJobById(id) {
  const rows = await request(`?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  return rows[0] ?? null;
}
