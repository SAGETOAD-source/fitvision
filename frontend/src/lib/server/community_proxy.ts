import { NextRequest, NextResponse } from "next/server";
import {
  backendFailure, backendFetch, bearerHeaders, clearSessionCookie, jsonBody,
  networkFailure, noStoreJson, tokenFromRequest, validateMutationRequest, verifySameOrigin,
} from "@/lib/server/backend_api";

type Feature = "community" | "gear";
const VALID_ID = "[1-9][0-9]{0,9}";
const relationship = new RegExp(`^relationships/${VALID_ID}$`);
const messages = new RegExp(`^relationships/${VALID_ID}/messages$`);
const listing = new RegExp(`^seller/listings/${VALID_ID}$`);
const buyerReport = new RegExp(`^listings/${VALID_ID}/reports$`);
const resolveReport = new RegExp(`^moderation/reports/${VALID_ID}/resolve$`);
const restoreListing = new RegExp(`^moderation/listings/${VALID_ID}/restore$`);
const MAX_BYTES = 12 * 1024;

export function allowedFeatureRoute(feature: Feature, path: string[], method: string): boolean {
  if (path.some((part) => !/^[a-z0-9-]{1,32}$/.test(part))) return false;
  const route = path.join("/");
  if (feature === "community") {
    if (method === "GET") return route === "me" || messages.test(route);
    if (method === "POST") return ["coach/enable", "coach/invites", "coach/accept", "plans", "checkins"].includes(route) || messages.test(route);
    return method === "DELETE" && relationship.test(route);
  }
  if (method === "GET") return route === "" || route === "seller" || route === "moderation";
  if (method === "POST") return route === "seller" || route === "seller/listings"
    || buyerReport.test(route) || resolveReport.test(route) || restoreListing.test(route);
  return (method === "PATCH" || method === "DELETE") && listing.test(route);
}

async function boundedBody(request: NextRequest): Promise<string | NextResponse> {
  const stream = request.body;
  if (!stream) return noStoreJson({ detail: "A JSON body is required." }, 422);
  const length = request.headers.get("content-length");
  if (length && Number(length) > MAX_BYTES) return noStoreJson({ detail: "Request is too large." }, 413);
  const reader = stream.getReader();
  try {
    let bytes = 0;
    let raw = "";
    const decoder = new TextDecoder("utf-8", { fatal: true });
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > MAX_BYTES) {
        void reader.cancel().catch(() => {});
        return noStoreJson({ detail: "Request is too large." }, 413);
      }
      raw += decoder.decode(part.value, { stream: true });
    }
    raw += decoder.decode();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") return noStoreJson({ detail: "Expected a JSON object." }, 422);
    return raw;
  } catch {
    return noStoreJson({ detail: "Malformed JSON body." }, 422);
  }
}

export async function proxyCommunityFeature(request: NextRequest, feature: Feature, path: string[]) {
  const method = request.method;
  if (!allowedFeatureRoute(feature, path, method)) return noStoreJson({ detail: "Unknown route." }, 404);
  const publicList = feature === "gear" && path.length === 0 && method === "GET";
  const token = tokenFromRequest(request);
  if (!publicList && !token) return noStoreJson({ detail: "Sign in to continue." }, 401);

  let body: string | undefined;
  if (method === "DELETE") {
    const origin = verifySameOrigin(request);
    if (origin) return origin;
  } else if (method !== "GET") {
    const guard = validateMutationRequest(request);
    if (guard) return guard;
    const parsed = await boundedBody(request);
    if (typeof parsed !== "string") return parsed;
    body = parsed;
  }

  let search = "";
  const staffQueue = feature === "gear" && path.length === 1 && path[0] === "moderation";
  if (method === "GET" && (publicList || staffQueue || (feature === "community" && messages.test(path.join("/"))))) {
    const params = new URLSearchParams();
    const incoming = request.nextUrl.searchParams;
    const keys = publicList ? ["category", "limit", "offset"] : staffQueue ? ["limit", "offset", "status"] : ["limit", "before_id"];
    for (const key of keys) {
      const values = incoming.getAll(key);
      if (values.length > 1) return noStoreJson({ detail: "Duplicate query parameter." }, 422);
      const value = values[0];
      if (value === undefined) continue;
      if (!(key === "category" ? /^(weights|bands|mats|accessories|other)$/.test(value) : key === "status" ? /^(pending|dismissed|hidden)$/.test(value) : /^\d{1,10}$/.test(value)))
        return noStoreJson({ detail: "Invalid query parameter." }, 422);
      params.set(key, value);
    }
    if (params.size) search = `?${params.toString()}`;
  }
  const route = path.length ? `/v1/${feature}/${path.join("/")}` : `/v1/${feature}`;
  try {
    const jsHeaders = body ? { "Content-Type": "application/json" } : undefined;
    const upstream = await backendFetch(route + search, {
      method,
      headers: token && !publicList ? bearerHeaders(token, jsHeaders) : jsHeaders,
      body,
      redirect: "error",
      signal: request.signal,
    });
    if (upstream.status === 204) return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    const data = await jsonBody(upstream);
    if (upstream.status === 401 && !publicList) {
      const response = noStoreJson({ detail: "Your session expired. Sign in again." }, 401);
      clearSessionCookie(response);
      return response;
    }
    if (!upstream.ok) return backendFailure(upstream, data);
    return noStoreJson(data, upstream.status);
  } catch {
    return networkFailure();
  }
}
