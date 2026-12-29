const FORMATS = new Set(["16:9", "9:16", "1:1"]);

function isSafeHttpsUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validateRenderRequest(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "A render request is required.";
  if (!Array.isArray(payload.scenes) || payload.scenes.length < 1 || payload.scenes.length > 12) {
    return "Provide between 1 and 12 scenes.";
  }
  if (!isSafeHttpsUrl(payload.voiceoverUrl)) return "A valid HTTPS voiceover audio URL is required.";
  if (payload.format !== undefined && !FORMATS.has(payload.format)) return "Unsupported video format.";

  let totalDuration = 0;
  for (const [index, scene] of payload.scenes.entries()) {
    if (!scene || typeof scene !== "object" || Array.isArray(scene)) return `Scene ${index + 1} is invalid.`;
    if (!isSafeHttpsUrl(scene.imageUrl)) return `Scene ${index + 1} needs a valid HTTPS image URL.`;
    if (typeof scene.narration !== "string" || !scene.narration.trim() || scene.narration.length > 5000) {
      return `Scene ${index + 1} narration must contain 1–5000 characters.`;
    }
    if (!Number.isFinite(scene.durationSeconds) || scene.durationSeconds < 2 || scene.durationSeconds > 30) {
      return `Scene ${index + 1} duration must be between 2 and 30 seconds.`;
    }
    totalDuration += scene.durationSeconds;
  }
  if (totalDuration > 180) return "A render is limited to 180 seconds.";
  return null;
}
