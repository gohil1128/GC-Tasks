import { signIn } from "@/lib/auth";
import { hubAccount } from "@/modules/hub/account";
import { OWN_LOGIN } from "@/modules/hub/links";
import { readPass } from "@/modules/hub/pass";

/*
  "Open" on God's Chai Hub posts a pass here. A good one starts this app's own
  ordinary session. The "hub" provider in lib/auth.ts checks the pass again, so
  nothing depends on this route having done it.
*/
export const dynamic = "force-dynamic";

const go = (to: string) => new Response(null, { status: 303, headers: { Location: to } });

export async function POST(req: Request) {
  const token = (await req.formData().catch(() => null))?.get("pass");
  const pass = readPass(token, "signin");
  if (!pass) return go(OWN_LOGIN);
  if (!(await hubAccount(pass.email))) return go(new URL("/#/no-account/tasks", pass.hub).href);
  try {
    await signIn("hub", { pass: String(token), redirect: false });
  } catch (e) {
    console.error("[hub] sign-in failed:", e instanceof Error ? e.message : e);
    return go(OWN_LOGIN);
  }
  return go(pass.next);
}
