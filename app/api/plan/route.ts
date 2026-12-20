import { NextResponse } from "next/server";

type Scene = {
  number: number;
  title: string;
  narration: string;
  estimatedSeconds: number;
  visualBrief: string;
};

const allowedLanguages = ["Hindi", "English", "Hinglish", "Spanish", "French"];
const allowedFormats = ["16:9", "9:16", "1:1"];
const allowedStyles = ["Cinematic", "Documentary", "Animated", "Minimal", "Horror", "Product commercial"];

function splitIntoScenes(script: string): string[] {
  const paragraphs = script
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);

  const source = paragraphs.length > 1 ? paragraphs : [script.trim()];
  const scenes: string[] = [];

  for (const block of source) {
    const sentences = block.match(/[^.!?।]+[.!?।]?/g) ?? [block];
    let current = "";

    for (const sentence of sentences) {
      const clean = sentence.trim();
      if (!clean) continue;
      if (current && (current + " " + clean).split(/\s+/).length > 48) {
        scenes.push(current);
        current = clean;
      } else {
        current = current ? current + " " + clean : clean;
      }
    }
    if (current) scenes.push(current);
  }

  return scenes.slice(0, 12);
}

function makeVisualBrief(narration: string, style: string, format: string): string {
  const direction: Record<string, string> = {
    Cinematic: "Use expressive composition, motivated lighting, depth, and a deliberate camera move.",
    Documentary: "Use grounded, observational framing, natural light, and realistic environmental detail.",
    Animated: "Use coherent animated characters, readable silhouettes, and expressive movement.",
    Minimal: "Use a clean composition, restrained motion, and a small number of visual elements.",
    Horror: "Use controlled shadows, negative space, unsettling atmosphere, and slow camera movement.",
    "Product commercial": "Use polished product framing, clear focal hierarchy, and premium studio or lifestyle lighting."
  };

  return `${direction[style]} Frame for ${format}: ${narration}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      script?: unknown;
      language?: unknown;
      format?: unknown;
      style?: unknown;
    };
    const script = typeof body.script === "string" ? body.script.trim() : "";
    const language = typeof body.language === "string" && allowedLanguages.includes(body.language) ? body.language : "Hindi";
    const format = typeof body.format === "string" && allowedFormats.includes(body.format) ? body.format : "16:9";
    const style = typeof body.style === "string" && allowedStyles.includes(body.style) ? body.style : "Cinematic";

    if (script.length < 30) {
      return NextResponse.json(
        { error: "Please provide a script with at least 30 characters." },
        { status: 400 }
      );
    }

    if (script.length > 20000) {
      return NextResponse.json(
        { error: "The script must be 20,000 characters or fewer." },
        { status: 400 }
      );
    }

    const chunks = splitIntoScenes(script);
    const scenes: Scene[] = chunks.map((narration, index) => {
      const words = narration.split(/\s+/).filter(Boolean).length;
      return {
        number: index + 1,
        title: "Scene " + String(index + 1).padStart(2, "0"),
        narration,
        estimatedSeconds: Math.max(5, Math.min(18, Math.ceil((words / 2.4) / 5) * 5)),
        visualBrief: makeVisualBrief(narration, style, format)
      };
    });

    return NextResponse.json({
      scenes,
      totalScenes: scenes.length,
      estimatedDurationSeconds: scenes.reduce(
        (total, scene) => total + scene.estimatedSeconds,
        0
      ),
      settings: { language, format, style },
      engine: "local-script-planner-v2",
      note: "Rule-based planning preview only. Visual briefs are not generated images and no video has been rendered."
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid request. Please try again." },
      { status: 400 }
    );
  }
}
