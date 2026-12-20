import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const output = resolve(process.argv[2] || "artifacts/kreovio-hindi-smoke-test.mp4");
const work = await mkdtemp(join(tmpdir(), "kreovio-hindi-smoke-"));
const run = (command, args) => new Promise((resolvePromise, reject) => {
  const child = spawn(command, args, { stdio: ["ignore", "ignore", "pipe"] });
  let stderr = "";
  child.stderr.on("data", (chunk) => { stderr = (stderr + chunk.toString()).slice(-5000); });
  child.on("error", reject);
  child.on("close", (code) => code === 0 ? resolvePromise() : reject(new Error(`${command} failed (${code}): ${stderr}`)));
});
function ppm(path, width, height, colorA, colorB) {
  const header = Buffer.from(`P6\\n${width} ${height}\\n255\\n`);
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const color = y < height / 2 ? colorA : colorB;
    const offset = (y * width + x) * 3;
    pixels[offset] = color[0]; pixels[offset + 1] = color[1]; pixels[offset + 2] = color[2];
  }
  return writeFile(path, Buffer.concat([header, pixels]));
}
try {
  await run("espeak-ng", ["--voices=hi"]);
  await mkdir(resolve(output, ".."), { recursive: true });
  const first = join(work, "scene-1.ppm");
  const second = join(work, "scene-2.ppm");
  const audio = join(work, "hindi-voice.wav");
  const subtitles = join(work, "captions.srt");
  await ppm(first, 1280, 720, [17, 28, 48], [39, 61, 82]);
  await ppm(second, 1280, 720, [65, 35, 48], [25, 25, 38]);
  const hindi = "नमस्कार! यह क्रेवियो का हिंदी वीडियो परीक्षण है। अब आपकी कहानी को आवाज़, दृश्य और उपशीर्षक के साथ वीडियो में बदला जा रहा है।";
  await run("espeak-ng", ["-v", "hi", "-s", "135", "-w", audio, hindi]);
  await writeFile(subtitles, "1\\n00:00:00,000 --> 00:00:04,000\\nनमस्कार! यह क्रेवियो का हिंदी वीडियो परीक्षण है।\\n\\n2\\n00:00:04,000 --> 00:00:09,000\\nकहानी, आवाज़ और दृश्य एक वीडियो में।\\n", "utf8");
  await run("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y",
    "-loop", "1", "-framerate", "25", "-t", "4", "-i", first,
    "-loop", "1", "-framerate", "25", "-t", "5", "-i", second,
    "-i", audio, "-i", subtitles,
    "-filter_complex",
    "[0:v]scale=1280:720,setsar=1,fps=25,format=yuv420p[v0];[1:v]scale=1280:720,setsar=1,fps=25,format=yuv420p[v1];[v0][v1]concat=n=2:v=1:a=0[v];[2:a]aresample=48000,apad,atrim=0:9[a]",
    "-map", "[v]", "-map", "[a]", "-map", "3:s:0",
    "-c:v", "libx264", "-preset", "ultrafast", "-crf", "28",
    "-c:a", "aac", "-b:a", "128k", "-c:s", "mov_text",
    "-t", "9", "-movflags", "+faststart", output
  ]);
  const probe = await new Promise((resolvePromise, reject) => {
    const child = spawn("ffprobe", ["-v", "error", "-show_entries", "format=duration,size:stream=codec_type,codec_name", "-of", "json", output], { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = ""; let stderr = "";
    child.stdout.on("data", (chunk) => stdout += chunk);
    child.stderr.on("data", (chunk) => stderr += chunk);
    child.on("error", reject);
    child.on("close", (code) => code === 0 ? resolvePromise(stdout) : reject(new Error(stderr)));
  });
  const metadata = JSON.parse(probe);
  const types = new Set((metadata.streams || []).map((stream) => stream.codec_type));
  if (!types.has("video") || !types.has("audio") || !types.has("subtitle") || Number(metadata.format?.duration) < 8) {
    throw new Error("MP4 verification failed: expected video, Hindi voice audio, subtitle stream and at least 8 seconds.");
  }
  const stat = await readFile(output);
  if (stat.length < 10000) throw new Error("MP4 output is unexpectedly small.");
  process.stdout.write(JSON.stringify({ ok: true, output, bytes: stat.length, durationSeconds: Number(metadata.format.duration), streams: metadata.streams, voice: "espeak-ng Hindi (offline test voice)", note: "Pipeline smoke test only; generated test visuals and robotic offline Hindi voice are not production AI media." }, null, 2) + "\\n");
} finally {
  await rm(work, { recursive: true, force: true });
}
