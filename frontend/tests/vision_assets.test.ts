import { describe, expect, it } from "vitest";
import { FilesetResolver } from "@mediapipe/tasks-vision";
import { POSE_MODEL_PATH, VISION_RUNTIME_PATH } from "../src/lib/vision_assets";

describe("workout assets", () => {
  it("resolves the installed loader, binary and model on the application origin", async () => {
    const vision = await FilesetResolver.forVisionTasks(VISION_RUNTIME_PATH);
    expect(vision.wasmLoaderPath).toMatch(/^\/vision\/vision_wasm_(nosimd_)?internal\.js$/);
    expect(vision.wasmBinaryPath).toBe(vision.wasmLoaderPath.replace(/\.js$/, ".wasm"));
    expect(POSE_MODEL_PATH).toBe("/vision/pose_landmarker_lite.task");
  });
});
