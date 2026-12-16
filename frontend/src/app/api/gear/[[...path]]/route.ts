import { NextRequest } from "next/server";
import { proxyCommunityFeature } from "@/lib/server/community_proxy";

type Context = { params: Promise<{ path?: string[] }> };
async function handle(request: NextRequest, { params }: Context) {
  return proxyCommunityFeature(request, "gear", (await params).path ?? []);
}
export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
