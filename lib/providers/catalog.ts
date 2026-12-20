export type ProviderId = "google-cloud-tts" | "fal-flux-2-dev";

export type GenerationEstimateInput = {
  narrationCharacters?: number;
  imageCount?: number;
  imageMegapixels?: number;
};

export type ProviderEstimate = {
  provider: ProviderId;
  currency: "USD";
  estimatedCostUsd: number;
  pricingBasis: string;
  notes: string[];
};

export const providerCatalog = {
  "google-cloud-tts": {
    displayName: "Google Cloud Text-to-Speech",
    capability: "Hindi narration",
    unit: "characters",
    // Published list prices; free-tier eligibility and remaining quota are account-specific.
    standardUsdPerMillionCharacters: 4,
    neural2UsdPerMillionCharacters: 16,
    chirp3HdUsdPerMillionCharacters: 30,
    pricingChecked: "2026-12-20",
    docsUrl: "https://cloud.google.com/text-to-speech/pricing"
  },
  "fal-flux-2-dev": {
    displayName: "fal.ai FLUX.2 [dev]",
    capability: "Scene image generation",
    unit: "megapixels",
    usdPerMegapixel: 0.012,
    pricingChecked: "2026-12-20",
    docsUrl: "https://fal.ai/models/fal-ai/flux-2/api"
  }
} as const;

const roundUsd = (value: number) => Math.round(value * 10000) / 10000;

export function estimateGenerationCost(input: GenerationEstimateInput): ProviderEstimate[] {
  const chars = Math.max(0, Math.floor(input.narrationCharacters ?? 0));
  const count = Math.max(0, Math.floor(input.imageCount ?? 0));
  const megapixels = Math.max(0, input.imageMegapixels ?? 1);
  return [
    {
      provider: "google-cloud-tts",
      currency: "USD",
      estimatedCostUsd: roundUsd((chars / 1_000_000) * providerCatalog["google-cloud-tts"].standardUsdPerMillionCharacters),
      pricingBasis: "Google Cloud Standard voice published list price ($4 per 1M characters).",
      notes: ["Gross estimate before any eligible free quota, taxes, discounts or account-specific credits.", "Actual price depends on selected voice tier and billable character rules."]
    },
    {
      provider: "fal-flux-2-dev",
      currency: "USD",
      estimatedCostUsd: roundUsd(count * megapixels * providerCatalog["fal-flux-2-dev"].usdPerMegapixel),
      pricingBasis: "fal.ai FLUX.2 [dev] published rate ($0.012 per megapixel).",
      notes: ["Assumes one output image per scene at the requested megapixel size.", "Retries, upscaling, taxes and provider pricing changes are not included."]
    }
  ];
}
