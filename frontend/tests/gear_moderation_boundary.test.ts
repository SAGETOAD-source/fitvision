import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { allowedFeatureRoute, proxyCommunityFeature } from "@/lib/server/community_proxy";

describe("gear moderation request boundary", () => {
  it("offers only the explicit buyer and review endpoints", () => {
    expect(allowedFeatureRoute("gear", ["listings","22","reports"], "POST")).toBe(true);
    expect(allowedFeatureRoute("gear", ["moderation"], "GET")).toBe(true);
    expect(allowedFeatureRoute("gear", ["moderation","reports","1","resolve"], "POST")).toBe(true);
    expect(allowedFeatureRoute("gear", ["moderation","listings","9","restore"], "POST")).toBe(true);
    for (const id of ["..", "5%2Fmoderation", "0", "01", "-1", "123456789001"]) {
      expect(allowedFeatureRoute("gear", ["listings",id,"reports"], "POST")).toBe(false);
    }
    expect(allowedFeatureRoute("gear", ["moderation","reports"], "GET")).toBe(false);
    expect(allowedFeatureRoute("gear", ["moderation","reports","1","resolve"], "GET")).toBe(false);
  });

  it("never treats a moderation queue as the public catalogue", async () => {
    const req = new NextRequest("https://fitvision.test/api/gear/moderation");
    const result = await proxyCommunityFeature(req, "gear", ["moderation"]);
    expect(result.status).toBe(401);
    expect(result.headers.get("cache-control")).toBe("no-store");
  });

  it("rejects cross-site reporting and moderator actions before any upstream request", async () => {
    const paths = [["listings","22","reports"], ["moderation","reports","1","resolve"], ["moderation","listings","9","restore"]];
    for (const path of paths) {
      const req = new NextRequest(`https://fitvision.test/api/gear/${path.join("/")}`, {
        method: "POST",
        headers: { origin: "https://external.test", "content-type": "application/json", cookie: "fitvision_session=signed-in-test" },
        body: "{}",
      });
      expect((await proxyCommunityFeature(req, "gear", path)).status).toBe(403);
    }
  });
});
