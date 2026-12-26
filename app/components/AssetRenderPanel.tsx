"use client";

import { useState } from "react";

type Scene = {
  number: number;
  title: string;
  narration: string;
  estimatedSeconds: number;
  visualBrief: string;
};

type Props = { scenes: Scene[]; format: "16:9" | "9:16" | "1:1" };

export default function AssetRenderPanel({ scenes, format }: Props) {
  const [voiceoverUrl, setVoiceoverUrl] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function updateImage(index: number, value: string) {
    setImageUrls((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });
  }

  async function renderVideo() {
    if (!voiceoverUrl.trim() || scenes.some((_, index) => !imageUrls[index]?.trim())) {
      setMessage("Add one HTTPS image URL for every scene and an HTTPS voiceover audio URL.");
      return;
    }
    const renderScenes = scenes.map((scene, index) => ({
      imageUrl: imageUrls[index].trim(),
      narration: scene.narration,
      durationSeconds: Math.max(2, Math.min(30, scene.estimatedSeconds))
    }));
    if (renderScenes.reduce((sum, scene) => sum + scene.durationSeconds, 0) > 180) {
      setMessage("This render exceeds the 180-second limit. Shorten the script or reduce scene durations.");
      return;
    }

    setBusy(true);
    setMessage("Sending your assets to the private render worker…");
    try {
      const response = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, voiceoverUrl: voiceoverUrl.trim(), scenes: renderScenes })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "The render request could not be completed.");
      }
      const blob = await response.blob();
      if (!blob.size || blob.type !== "video/mp4") throw new Error("The render worker did not return a valid MP4 file.");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "kreovio-video.mp4";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage("MP4 received. Check your browser downloads.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Video rendering failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="asset-render">
      <div className="asset-render-heading">
        <div><span className="section-kicker">NEXT / ASSEMBLE YOUR VIDEO</span><h3>Render with your assets</h3></div>
        <span>{scenes.length} scenes · {format}</span>
      </div>
      <p>Provide an HTTPS image URL for each scene and a voiceover audio URL. Kreovio will assemble them with scene-timed captions into an MP4. This step does not generate AI assets.</p>
      <label className="field-label" htmlFor="voiceover-url">VOICEOVER AUDIO URL (HTTPS)</label>
      <input id="voiceover-url" className="asset-url-input" type="url" placeholder="https://your-approved-host.com/voiceover.mp3" value={voiceoverUrl} onChange={(event) => setVoiceoverUrl(event.target.value)} />
      <div className="asset-scene-list">
        {scenes.map((scene, index) => (
          <label className="asset-scene-row" key={scene.number}>
            <span>SCENE {scene.number} · {scene.title}</span>
            <input className="asset-url-input" type="url" placeholder="HTTPS image URL" value={imageUrls[index] || ""} onChange={(event) => updateImage(index, event.target.value)} />
          </label>
        ))}
      </div>
      {message && <p className="asset-render-message" role="status">{message}</p>}
      <button className="primary-button" type="button" onClick={renderVideo} disabled={busy}>
        {busy ? "Rendering video…" : "Render and download MP4"} <span>→</span>
      </button>
    </section>
  );
}
