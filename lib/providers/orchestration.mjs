import {
  validateNarrationRequest,
  validateVisualRequest
} from "./contracts.mjs";

/**
 * Runs the scene-to-provider orchestration against injected adapters.
 * The default mock adapters return fixture URLs only; this function never
 * enables paid providers or downloads media.
 */
export async function createVideoDraft(input, providers) {
  if (!providers || typeof providers.synthesizeNarration !== "function" || typeof providers.generateImage !== "function") {
    throw new TypeError("Narration and visual provider adapters are required.");
  }
  if (!input || !Array.isArray(input.scenes) || input.scenes.length < 1 || input.scenes.length > 12) {
    throw new RangeError("A draft must contain between 1 and 12 planned scenes.");
  }

  const narrationRequest = validateNarrationRequest({
    text: input.scenes.map((scene) => scene.narration).join("\n"),
    language: input.language
  });

  const narration = await providers.synthesizeNarration(narrationRequest);
  const scenes = [];

  for (const scene of input.scenes) {
    if (!scene || typeof scene.narration !== "string" || typeof scene.visualBrief !== "string") {
      throw new TypeError("Every planned scene needs narration and a visual brief.");
    }
    const visualRequest = validateVisualRequest({
      prompt: scene.visualBrief,
      width: input.width ?? 1280,
      height: input.height ?? 720,
      aspectRatio: input.aspectRatio ?? "16:9"
    });
    const visual = await providers.generateImage(visualRequest);
    scenes.push({
      number: scene.number,
      narration: scene.narration,
      estimatedSeconds: scene.estimatedSeconds ?? null,
      visual
    });
  }

  const mockOnly = narration.mockOnly === true && scenes.every((scene) => scene.visual.mockOnly === true);
  return {
    status: mockOnly ? "preview-only" : "assets-prepared",
    mode: mockOnly ? "mock-only" : "provider-adapters",
    mockOnly,
    narration,
    scenes,
    renderReady: false,
    message: mockOnly
      ? "Mock workflow completed. Fixture URLs are not real media; no MP4 was rendered."
      : "Provider assets are prepared. Rendering and secure media storage are separate steps."
  };
}
