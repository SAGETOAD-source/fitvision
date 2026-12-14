import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const output = new URL("public/vision/", root);
const runtime = new URL("node_modules/@mediapipe/tasks-vision/wasm/", root);
const source = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const model = new URL("pose_landmarker_lite.task", output);
const digest = "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a";
const matches = (data) => createHash("sha256").update(data).digest("hex") === digest;

async function prepareModel() {
  try {
    if (matches(await readFile(model))) return;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  console.log("Fetching the pinned MediaPipe pose model...");
  const response = await fetch(source, {
    redirect: "error",
    signal: AbortSignal.timeout(180_000),
  });
  if (!response.ok) throw new Error(`Pose model download returned HTTP ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  if (!matches(data)) throw new Error("Pose model checksum mismatch. Refusing to use it.");
  await writeFile(model, data);
}

await mkdir(output, { recursive: true });
await prepareModel();

// FilesetResolver picks the SIMD or non-SIMD classic loader for this browser.
for (const variant of ["internal", "nosimd_internal"]) {
  for (const suffix of ["js", "wasm"]) {
    const name = `vision_wasm_${variant}.${suffix}`;
    await copyFile(new URL(name, runtime), new URL(name, output));
  }
}

// Include the standard Apache 2.0 terms bundled with the build toolchain.
const terms = await readFile(new URL("node_modules/typescript/LICENSE.txt", root), "utf8");
await writeFile(new URL("LICENSE.txt", output),
  "MediaPipe Tasks Vision runtime, Google LLC. https://github.com/google-ai-edge/mediapipe\n" +
  "Pose Landmarker Lite model source: " + source + "\n\n" + terms);
console.log("Verified pose model and prepared local MediaPipe runtime.");
