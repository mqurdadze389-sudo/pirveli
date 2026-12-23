import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/config";
import { GOOGLE_COOKIE, GOOGLE_COOKIE_PATH, fetchGoogleProfile, type GoogleFlow } from "@/lib/auth/google";
import { createSession } from "@/lib/auth/session";
import { getRepo } from "@/lib/repos";

/** GET /api/auth/google/callback — Google returns here; signs the user in, creating the account if needed. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const flow = readFlow(request.cookies.get(GOOGLE_COOKIE)?.value);

  const finish = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url));
    response.headers.set("Cache-Control", "no-store");
    response.cookies.set(GOOGLE_COOKIE, "", { path: GOOGLE_COOKIE_PATH, maxAge: 0 });
    return response;
  };
  const backToLogin = (error?: "google" | "banned") => {
    const query = new URLSearchParams();
    if (error) query.set("error", error);
    if (flow?.next) query.set("next", flow.next);
    return finish(`/login?${query}`);
  };

  // The state must match the cookie set in this browser (prevents login CSRF).
  if (!flow || params.get("state") !== flow.state) return backToLogin("google");
  if (params.get("error") === "access_denied") return backToLogin(); // the user pressed Cancel
  const code = params.get("code");
  if (!code) return backToLogin("google");

  try {
    const profile = await fetchGoogleProfile(code, flow.verifier);
    const user = await (await getRepo()).findOrCreateGoogleUser(profile);
    if (user.status !== "active") return backToLogin("banned");
    await createSession(user);
  } catch (err) {
    console.error("[auth] google sign-in failed:", err);
    return backToLogin("google");
  }
  return finish(safeNext(flow.next));
}

function readFlow(value: string | undefined): GoogleFlow | null {
  try {
    const flow = JSON.parse(value ?? "") as GoogleFlow;
    return flow?.state && flow.verifier ? flow : null;
  } catch {
    return null;
  }
}
