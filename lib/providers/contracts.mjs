const SUPPORTED_LANGUAGES = new Set(["hi", "en", "hinglish", "es", "fr"]);

export function validateNarrationRequest(input) {
  if (!input || typeof input !== "object") throw new TypeError("Narration input must be an object.");
  if (typeof input.text !== "string" || input.text.trim().length === 0) throw new TypeError("Narration text is required.");
  if (input.text.length > 2_000_000) throw new RangeError("Narration text exceeds 2,000,000 characters.");
  if (!SUPPORTED_LANGUAGES.has(input.language)) throw new TypeError("Unsupported narration language.");
  return { text: input.text.trim(), language: input.language, voice: input.voice ?? "default" };
}

export function validateVisualRequest(input) {
  if (!input || typeof input !== "object") throw new TypeError("Visual input must be an object.");
  if (typeof input.prompt !== "string" || input.prompt.trim().length === 0) throw new TypeError("Visual prompt is required.");
  if (input.prompt.length > 4_000) throw new RangeError("Visual prompt exceeds 4,000 characters.");
  const { width, height } = input;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 256 || height < 256 || width > 2048 || height > 2048) {
    throw new RangeError("Visual dimensions must be whole numbers between 256 and 2048 pixels.");
  }
  if (width * height > 4_000_000) throw new RangeError("Visual output exceeds the 4-megapixel preview limit.");
  return { prompt: input.prompt.trim(), width, height, aspectRatio: input.aspectRatio ?? "16:9" };
}

function validateHttpsUrl(value, label) {
  if (typeof value !== "string") throw new TypeError(`${label} URL is required.`);
  let parsed;
  try { parsed = new URL(value); } catch { throw new TypeError(`${label} URL is invalid.`); }
  if (parsed.protocol !== "https:") throw new TypeError(`${label} URL must use HTTPS.`);
  return parsed.toString();
}

export function validateNarrationResult(result) {
  if (!result || typeof result !== "object") throw new TypeError("Narration provider returned no result.");
  const audioUrl = validateHttpsUrl(result.audioUrl, "Audio");
  if (!["audio/mpeg", "audio/wav", "audio/mp4", "audio/ogg"].includes(result.contentType)) {
    throw new TypeError("Narration provider returned an unsupported audio content type.");
  }
  return { audioUrl, contentType: result.contentType, durationSeconds: result.durationSeconds ?? null };
}

export function validateVisualResult(result) {
  if (!result || typeof result !== "object") throw new TypeError("Visual provider returned no result.");
  const imageUrl = validateHttpsUrl(result.imageUrl, "Image");
  if (!["image/jpeg", "image/png", "image/webp"].includes(result.contentType)) {
    throw new TypeError("Visual provider returned an unsupported image content type.");
  }
  return { imageUrl, contentType: result.contentType, width: result.width ?? null, height: result.height ?? null };
}

/**
 * Contract-only mocks. They never call a network service and return deliberately
 * non-routable fixture URLs, so they cannot be mistaken for renderable media.
 */
export function createMockProviderSet() {
  return {
    mode: "mock-only",
    async synthesizeNarration(input) {
      const request = validateNarrationRequest(input);
      return {
        provider: "mock",
        mockOnly: true,
        request,
        ...validateNarrationResult({
          audioUrl: "https://media.kreovio.test/fixtures/hindi-voice.wav",
          contentType: "audio/wav",
          durationSeconds: 8
        })
      };
    },
    async generateImage(input) {
      const request = validateVisualRequest(input);
      return {
        provider: "mock",
        mockOnly: true,
        request,
        ...validateVisualResult({
          imageUrl: "https://media.kreovio.test/fixtures/scene.webp",
          contentType: "image/webp",
          width: request.width,
          height: request.height
        })
      };
    }
  };
}
