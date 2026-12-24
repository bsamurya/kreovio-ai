import { NextRequest, NextResponse } from "next/server";
import { getJobById } from "@/lib/jobs/store.mjs";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ jobId: string }> }) {
  const token = process.env.KREOVIO_JOBS_API_TOKEN;
  if (!token || request.headers.get("authorization") !== `Bearer ${token}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { jobId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(jobId)) {
    return NextResponse.json({ error: "Invalid job ID." }, { status: 400 });
  }
  try {
    const job = await getJobById(jobId);
    if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });
    return NextResponse.json({ job });
  } catch {
    return NextResponse.json({ error: "Job storage unavailable." }, { status: 503 });
  }
}
