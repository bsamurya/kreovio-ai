import { NextResponse } from "next/server";

type Scene = {
  number: number;
  title: string;
  narration: string;
  estimatedSeconds: number;
};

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

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { script?: unknown };
    const script = typeof body.script === "string" ? body.script.trim() : "";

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
        estimatedSeconds: Math.max(5, Math.min(18, Math.ceil((words / 2.4) / 5) * 5))
      };
    });

    return NextResponse.json({
      scenes,
      totalScenes: scenes.length,
      estimatedDurationSeconds: scenes.reduce(
        (total, scene) => total + scene.estimatedSeconds,
        0
      ),
      engine: "local-script-planner-v1",
      note: "This is a draft scene breakdown, not an AI-rendered video."
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid request. Please try again." },
      { status: 400 }
    );
  }
}
