import test from "node:test";
import assert from "node:assert/strict";
import { createMockProviderSet } from "./contracts.mjs";
import { createVideoDraft } from "./orchestration.mjs";

test("orchestrator connects narration and every planned scene to mock adapters", async () => {
  const result = await createVideoDraft({
    language: "hi",
    aspectRatio: "16:9",
    scenes: [
      { number: 1, narration: "रात बहुत अंधेरी थी।", visualBrief: "A cinematic empty village road at night.", estimatedSeconds: 6 },
      { number: 2, narration: "दरवाजा अपने आप खुल गया।", visualBrief: "An old wooden door opening in a dark house.", estimatedSeconds: 7 }
    ]
  }, createMockProviderSet());

  assert.equal(result.status, "preview-only");
  assert.equal(result.mockOnly, true);
  assert.equal(result.renderReady, false);
  assert.equal(result.scenes.length, 2);
  assert.equal(result.scenes[0].visual.mockOnly, true);
  assert.match(result.message, /no MP4 was rendered/);
});

test("orchestrator rejects an empty scene list", async () => {
  await assert.rejects(
    () => createVideoDraft({ language: "hi", scenes: [] }, createMockProviderSet()),
    /between 1 and 12/
  );
});

test("orchestrator requires both provider adapters", async () => {
  await assert.rejects(
    () => createVideoDraft({ language: "hi", scenes: [{ narration: "test", visualBrief: "test" }] }, {}),
    /adapters are required/
  );
});
