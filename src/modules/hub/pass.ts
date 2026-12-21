import crypto from "node:crypto";

/*
  Passes from God's Chai Hub (the GodsChai repository, docs/CONNECTING.md). The hub vouches for one
  person, to one app, for one minute, and signs it with a key only it holds. HUB_PUBLIC_KEY can check
  a pass but not make one. Without it both hub endpoints are off.
*/
const APP = "tasks";
const CLOCK_SKEW_S = 30;
const MAX_LIFE_S = 120;

export type HubPass = { hub: string; email: string; next: string };

/** A path on this site, or "/". The hub sends where to land after signing in. */
export function hubPath(value: unknown): string {
  if (typeof value !== "string" || value.length > 500 || !/^\/(?![/\\])/.test(value) || /[\u0000-\u001f\u007f\\]/.test(value)) return "/";
  const url = new URL(value, "http://app.invalid");
  const resolved = url.pathname + url.search + url.hash;
  return url.origin === "http://app.invalid" && !resolved.startsWith("//") ? resolved : "/";
}

/** The pass's contents if it is genuine, current, for this app and for this `use`; otherwise null. */
export function readPass(
  token: unknown,
  use: "signin" | "summary",
  { publicKey = process.env.HUB_PUBLIC_KEY, now = Date.now() }: { publicKey?: string; now?: number } = {},
): HubPass | null {
  if (!publicKey || typeof token !== "string" || token.length > 4000) return null;
  try {
    const [body, signature, extra] = token.split(".");
    if (!body || !signature || extra !== undefined) return null;
    const key = crypto.createPublicKey({ key: Buffer.from(publicKey, "base64url"), format: "der", type: "spki" });
    if (key.asymmetricKeyType !== "ed25519" || !crypto.verify(null, Buffer.from(body), key, Buffer.from(signature, "base64url"))) return null;
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    const t = Math.floor(now / 1000);
    if (p.v !== 1 || p.aud !== APP || p.use !== use || typeof p.email !== "string" || !p.email || typeof p.iss !== "string") return null;
    if (!Number.isInteger(p.iat) || !Number.isInteger(p.exp) || p.exp - p.iat > MAX_LIFE_S) return null;
    if (p.exp + CLOCK_SKEW_S <= t || p.iat - CLOCK_SKEW_S > t) return null;
    return { hub: p.iss, email: p.email.trim().toLowerCase(), next: hubPath(p.next) };
  } catch {
    return null;
  }
}

export const bearer = (header: string | null) => /^Bearer (\S+)$/.exec(header || "")?.[1] ?? null;
