import { estimateGenerationCost } from "@/lib/providers/catalog";

export const runtime = "nodejs";

type EstimateRequest = {
  narrationCharacters?: number;
  imageCount?: number;
  imageMegapixels?: number;
};

export async function POST(request: Request) {
  let input: EstimateRequest;
  try {
    input = (await request.json()) as EstimateRequest;
  } catch {
    return Response.json({ error: "Invalid JSON request." }, { status: 400 });
  }

  const values = [input.narrationCharacters ?? 0, input.imageCount ?? 0, input.imageMegapixels ?? 1];
  if (values.some((value) => typeof value !== "number" || !Number.isFinite(value) || value < 0)) {
    return Response.json({ error: "Estimate inputs must be non-negative numbers." }, { status: 400 });
  }
  if ((input.narrationCharacters ?? 0) > 2_000_000 || (input.imageCount ?? 0) > 100 || (input.imageMegapixels ?? 1) > 4) {
    return Response.json({ error: "Estimate exceeds the supported preview limits." }, { status: 400 });
  }

  return Response.json({
    estimates: estimateGenerationCost(input),
    disclaimer: "Planning estimate only. No provider is contacted and no credits or money are spent."
  });
}
