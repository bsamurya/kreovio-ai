"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import AssetRenderPanel from "./components/AssetRenderPanel";

type PlannedScene = { number: number; title: string; narration: string; estimatedSeconds: number; visualBrief: string };

const examples = [
  {
    label: "Product story",
    text: "A small idea can change an ordinary day. Show a creator discovering a simple solution, using it, and sharing the result with a friend."
  },
  {
    label: "Travel reel",
    text: "A quiet morning in the mountains. Mist moves through pine trees, sunlight touches a winding road, and a traveller reaches a peaceful viewpoint."
  },
  {
    label: "Horror short",
    text: "At 2:13 AM, the old house phone rings. The family has no landline. A whisper says: I am standing outside your room."
  }
];

export default function Home() {
  const [script, setScript] = useState("");
  const [language, setLanguage] = useState("Hindi");
  const [format, setFormat] = useState("16:9");
  const [style, setStyle] = useState("Cinematic");
  const [notice, setNotice] = useState("");
  const [scenes, setScenes] = useState<PlannedScene[]>([]);
  const [isPlanning, setIsPlanning] = useState(false);
  const wordCount = useMemo(
    () => script.trim().split(/\s+/).filter(Boolean).length,
    [script]
  );

  async function prepareProject() {
    if (script.trim().length < 30) {
      setNotice("Please add a little more detail (at least 30 characters) to your script.");
      setScenes([]);
      return;
    }
    setIsPlanning(true);
    setNotice("");
    setScenes([]);
    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script, language, format, style })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not prepare the scene plan.");
      setScenes(data.scenes);
      setNotice("Scene breakdown prepared. This is a planning preview; no video has been rendered yet.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setIsPlanning(false);
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Kreovio home">
          <span className="brand-mark">K</span>
          <span>Kreovio<span className="brand-dot">.</span>ai</span>
        </Link>
        <nav className="topnav" aria-label="Main navigation">
          <a href="#workspace">Studio</a>
          <a href="#workflow">How it works</a>
          <span className="beta-pill">EARLY BUILD</span>
        </nav>
      </header>

      <section className="hero">
        <div className="eyebrow"><span className="eyebrow-line" /> YOUR STORY. YOUR VIDEO.</div>
        <h1>Ideas deserve to<br /><span>move.</span></h1>
        <p className="hero-copy">
          Shape a script into a video concept. Build the story first — then bring it to life with the Kreovio rendering engine.
        </p>
        <a className="hero-link" href="#workspace">Open your studio <span>↓</span></a>
        <div className="hero-orbit orbit-one" />
        <div className="hero-orbit orbit-two" />
        <div className="hero-glow" />
      </section>

      <section className="workspace" id="workspace">
        <div className="section-heading">
          <div>
            <div className="section-kicker">01 / CREATION WORKSPACE</div>
            <h2>Start with a script</h2>
          </div>
          <span className="draft-status"><span /> DRAFT WORKSPACE</span>
        </div>

        <div className="studio-grid">
          <div className="script-panel">
            <div className="panel-top">
              <label htmlFor="script">Your story or script</label>
              <span className="word-count">{wordCount} words</span>
            </div>
            <textarea
              id="script"
              value={script}
              onChange={(event) => { setScript(event.target.value); setNotice(""); }}
              placeholder={"Paste your script here...\n\nDescribe the scenes, narration, mood, or message you want your video to communicate."}
              maxLength={20000}
            />
            <div className="textarea-footer">
              <span>{script.length.toLocaleString()} / 20,000 characters</span>
              <button className="text-button" onClick={() => { setScript(""); setNotice(""); }}>Clear script</button>
            </div>
            <div className="examples">
              <span className="examples-label">TRY AN EXAMPLE</span>
              {examples.map((example) => (
                <button key={example.label} onClick={() => { setScript(example.text); setNotice(""); }}>
                  {example.label} <span>↗</span>
                </button>
              ))}
            </div>
            {notice && <p className="notice" role="status">{notice}</p>}
            {scenes.length > 0 && <section className="scene-results" aria-live="polite"><h3>Draft scene plan</h3>{scenes.map((scene) => <article className="scene-card" key={scene.number}><strong>Scene {scene.number}: {scene.title}</strong><p>{scene.narration}</p><small>Estimated duration: {scene.estimatedSeconds}s</small><p className="scene-visual-brief"><strong>Visual direction draft:</strong> {scene.visualBrief}</p></article>)}</section>}
            {scenes.length > 0 && <AssetRenderPanel scenes={scenes} format={format as "16:9" | "9:16" | "1:1"} />}
            <button className="primary-button" onClick={prepareProject} disabled={isPlanning}>
              {isPlanning ? "Preparing brief..." : "Prepare video brief"} <span>→</span>
            </button>
            <p className="honest-note">This early build prepares your brief only. Actual video generation is not connected yet.</p>
          </div>

          <aside className="settings-panel">
            <div className="settings-title"><span className="settings-icon">✳</span><h3>Video direction</h3></div>
            <p className="settings-copy">Set the creative direction for your project.</p>

            <label className="field-label" htmlFor="language">VOICEOVER LANGUAGE</label>
            <select id="language" value={language} onChange={(event) => setLanguage(event.target.value)}>
              <option>Hindi</option><option>English</option><option>Hinglish</option><option>Spanish</option><option>French</option>
            </select>

            <label className="field-label" htmlFor="format">VIDEO FORMAT</label>
            <div className="format-options">
              {["16:9", "9:16", "1:1"].map((item) => (
                <button key={item} className={format === item ? "format-option selected" : "format-option"} onClick={() => setFormat(item)}>
                  <span className={"format-shape shape-" + item.replace(":", "-")} />{item}
                </button>
              ))}
            </div>

            <label className="field-label" htmlFor="style">VISUAL STYLE</label>
            <select id="style" value={style} onChange={(event) => setStyle(event.target.value)}>
              <option>Cinematic</option><option>Documentary</option><option>Animated</option><option>Minimal</option><option>Horror</option><option>Product commercial</option>
            </select>

            <div className="settings-summary">
              <span>PROJECT SETTINGS</span>
              <div><span>Language</span><strong>{language}</strong></div>
              <div><span>Format</span><strong>{format}</strong></div>
              <div><span>Visual style</span><strong>{style}</strong></div>
            </div>
          </aside>
        </div>
      </section>

      <section className="workflow" id="workflow">
        <div className="section-kicker">02 / THE CREATION FLOW</div>
        <h2>From words to a world.</h2>
        <div className="steps">
          <article><span className="step-no">01</span><h3>Write</h3><p>Start with a script, idea, or story.</p><span className="step-state">AVAILABLE NOW</span></article>
          <article><span className="step-no">02</span><h3>Direct</h3><p>Choose language, format, and visual direction.</p><span className="step-state">AVAILABLE NOW</span></article>
          <article className="future-step"><span className="step-no">03</span><h3>Generate</h3><p>Connect voice, scenes, music, and rendering.</p><span className="step-state">INTEGRATION PENDING</span></article>
          <article className="future-step"><span className="step-no">04</span><h3>Export</h3><p>Render and download your finished video.</p><span className="step-state">INTEGRATION PENDING</span></article>
        </div>
      </section>

      <footer className="footer">
        <Link className="brand" href="/"><span className="brand-mark">K</span><span>Kreovio<span className="brand-dot">.</span>ai</span></Link>
        <span>Make something that moves.</span>
        <span>© 2026 Kreovio.ai · Early build</span>
      </footer>
    </main>
  );
}
