import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  coachWorkoutFromOverview, parseAssignedPlanId, workoutCheckinDrafts,
} from "@/lib/coach_workout";
import { allowedFeatureRoute, proxyCommunityFeature } from "@/lib/server/community_proxy";
import type { WorkoutSegment } from "@/lib/workout_session";

describe("FitVision community boundaries", () => {
  it("only maps expected paths and methods, never arbitrary backend paths", () => {
    expect(allowedFeatureRoute("community", ["relationships", "8", "messages"], "POST")).toBe(true);
    expect(allowedFeatureRoute("community", ["relationships", "..", "messages"], "GET")).toBe(false);
    expect(allowedFeatureRoute("community", ["me"], "DELETE")).toBe(false);
    expect(allowedFeatureRoute("gear", [], "GET")).toBe(true);
    expect(allowedFeatureRoute("gear", ["seller","listings","1"], "POST")).toBe(false);
  });
  it("requires a session and rejects cross-site chat mutations", async () => {
    const guest = new NextRequest("https://fitvision.test/api/community/me");
    expect((await proxyCommunityFeature(guest,"community",["me"])).status).toBe(401);
    const crossSite = new NextRequest("https://fitvision.test/api/community/relationships/1/messages", {
      method:"POST", body: JSON.stringify({text:"hi"}),
      headers: { origin:"https://external.test","content-type":"application/json",cookie:"fitvision_session=test" },
    });
    expect((await proxyCommunityFeature(crossSite,"community",["relationships","1","messages"])).status).toBe(403);
  });
  it("bounds mutation payload, including without Content-Length", async () => {
    const req = new NextRequest("https://fitvision.test/api/community/checkins", {
      method:"POST", body: JSON.stringify({note:"x".repeat(15000)}),
      headers: { origin:"https://fitvision.test","content-type":"application/json",cookie:"fitvision_session=test" },
    });
    expect((await proxyCommunityFeature(req,"community",["checkins"])).status).toBe(413);
  });
  it("only maps assigned trainee workouts and validates exercise contract", () => {
    const observed = {
      relationships: [{ id: 2, role:"trainee" }],
      plans: [{ id: 3, title:"Friday", scheduled_date:"2026-12-18", relationship_id:2, exercises:[{exercise:"squat", sets:3, reps:10}] }],
    };
    expect(parseAssignedPlanId("3")).toBe(3);
    expect(parseAssignedPlanId("3?x=1")).toBeNull();
    expect(coachWorkoutFromOverview(observed,3)?.queue).toEqual([{exercise:"squat",targetSets:3,targetReps:10}]);
    expect(coachWorkoutFromOverview(observed,4)).toBeNull();
    expect(coachWorkoutFromOverview({...observed,relationships:[{id:2,role:"coach"}]},3)).toBeNull();
  });
  it("creates local review drafts from finished positive counts only", () => {
    const segment = { id:"seg-1", exercise:"squat", reps:8, startedAt:"2026-12-18T00:00:00Z",
      endedAt:"2026-12-18T00:01:00Z", saveStatus:"idle", saveError:null, savedWorkoutId:null } satisfies WorkoutSegment;
    expect(workoutCheckinDrafts([segment,{...segment,reps:6},{...segment,endedAt:null},{...segment,reps:0}],3))
      .toEqual([{planId:3,exercise:"squat",reps:14}]);
  });
});
