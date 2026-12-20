import test from "node:test";
import assert from "node:assert/strict";
import {
  createMockProviderSet,
  validateNarrationRequest,
  validateNarrationResult,
  validateVisualRequest,
  validateVisualResult
} from "./contracts.mjs";

test("Hindi narration request accepts valid text and applies a default voice", () => {
  assert.deepEqual(validateNarrationRequest({ text: "नमस्ते दुनिया", language: "hi" }), {
    text: "नमस्ते दुनिया", language: "hi", voice: "default"
  });
});

test("narration request rejects blank text and unsupported languages", () => {
  assert.throws(() => validateNarrationRequest({ text: " ", language: "hi" }), /required/);
  assert.throws(() => validateNarrationRequest({ text: "Hello", language: "xx" }), /Unsupported/);
});

test("visual request enforces dimensions and megapixel preview limit", () => {
  assert.equal(validateVisualRequest({ prompt: "A rainy street", width: 1920, height: 1080 }).width, 1920);
  assert.throws(() => validateVisualRequest({ prompt: "x", width: 2048, height: 2048 }), /4-megapixel/);
  assert.throws(() => validateVisualRequest({ prompt: "x", width: 100, height: 400 }), /between 256 and 2048/);
});

test("provider results must be HTTPS and use supported media types", () => {
  assert.throws(() => validateNarrationResult({ audioUrl: "http://example.com/a.wav", contentType: "audio/wav" }), /HTTPS/);
  assert.throws(() => validateVisualResult({ imageUrl: "https://example.com/a.gif", contentType: "image/gif" }), /unsupported/);
});

test("mock provider set fulfils both provider contracts without live calls", async () => {
  const providers = createMockProviderSet();
  assert.equal(providers.mode, "mock-only");
  const voice = await providers.synthesizeNarration({ text: "यह परीक्षण है", language: "hi" });
  const image = await providers.generateImage({ prompt: "An original cinematic village scene", width: 1280, height: 720 });
  assert.equal(voice.mockOnly, true);
  assert.equal(voice.contentType, "audio/wav");
  assert.equal(image.mockOnly, true);
  assert.equal(image.contentType, "image/webp");
  assert.equal(image.request.width, 1280);
});
