import test from "node:test";
import assert from "node:assert/strict";
import { validateRenderRequest } from "./request-validation.mjs";

const valid = {
  format: "16:9",
  voiceoverUrl: "https://media.example.com/voice.mp3",
  scenes: [{ imageUrl: "https://media.example.com/scene.jpg", narration: "नमस्ते", durationSeconds: 5 }]
};

test("accepts a valid HTTPS Hindi render request", () => {
  assert.equal(validateRenderRequest(valid), null);
});

test("rejects missing scenes and more than twelve scenes", () => {
  assert.match(validateRenderRequest({ ...valid, scenes: [] }), /between 1 and 12/);
  assert.match(validateRenderRequest({ ...valid, scenes: Array.from({ length: 13 }, () => valid.scenes[0]) }), /between 1 and 12/);
});

test("rejects insecure, credentialed and malformed media URLs", () => {
  assert.match(validateRenderRequest({ ...valid, voiceoverUrl: "http://media.example.com/voice.mp3" }), /HTTPS/);
  assert.match(validateRenderRequest({ ...valid, voiceoverUrl: "https://user:pass@media.example.com/voice.mp3" }), /HTTPS/);
  assert.match(validateRenderRequest({ ...valid, scenes: [{ ...valid.scenes[0], imageUrl: "not-a-url" }] }), /HTTPS image URL/);
});

test("rejects unsupported formats and invalid scene durations", () => {
  assert.match(validateRenderRequest({ ...valid, format: "4:3" }), /Unsupported/);
  assert.match(validateRenderRequest({ ...valid, scenes: [{ ...valid.scenes[0], durationSeconds: 1 }] }), /duration/);
  assert.match(validateRenderRequest({ ...valid, scenes: [{ ...valid.scenes[0], durationSeconds: 31 }] }), /duration/);
});

test("rejects excessive duration and empty or oversized narration", () => {
  assert.match(validateRenderRequest({ ...valid, scenes: Array.from({ length: 7 }, () => ({ ...valid.scenes[0], durationSeconds: 30 })) }), /180 seconds/);
  assert.match(validateRenderRequest({ ...valid, scenes: [{ ...valid.scenes[0], narration: " " }] }), /narration/);
  assert.match(validateRenderRequest({ ...valid, scenes: [{ ...valid.scenes[0], narration: "x".repeat(5001) }] }), /narration/);
});

test("rejects malformed top-level payloads", () => {
  assert.match(validateRenderRequest(null), /request is required/);
  assert.match(validateRenderRequest([]), /request is required/);
});
