import { hubAccount } from "@/modules/hub/account";
import { bearer, readPass } from "@/modules/hub/pass";
import { hubSummary } from "@/modules/hub/summary";

// One person's numbers for God's Chai Hub's home screen. The signed pass is the credential.
export const dynamic = "force-dynamic";

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  if (!process.env.HUB_PUBLIC_KEY) return reply({ error: "HUB_PUBLIC_KEY is not set" }, 503);
  const pass = readPass(bearer(req.headers.get("authorization")), "summary");
  if (!pass) return reply({ error: "UNAUTHORIZED" }, 401);
  const user = await hubAccount(pass.email);
  if (!user) return reply({ error: "NO_ACCOUNT" }, 403);
  return reply({ ok: true, ...(await hubSummary(user)) });
}
