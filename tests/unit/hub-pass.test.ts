import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bearer, hubPath, readPass } from "@/modules/hub/pass";

// The pass is the whole credential for a hub sign-in, so what is refused matters most.
const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
const HUB_PUBLIC_KEY = publicKey.export({ format: "der", type: "spki" }).toString("base64url");
/** A pass as the hub signs it. Overrides make the bad ones. */
function pass(over: Record<string, unknown> = {}, key = privateKey) {
  const iat = Math.floor(Date.now() / 1000);
  const claims = { v: 1, iss: "https://hub.example.com", aud: "tasks", use: "signin", email: "sam@example.com", iat, exp: iat + 60, ...over };
  const body = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return body + "." + crypto.sign(null, Buffer.from(body), key).toString("base64url");
}

describe("hub passes", () => {
  beforeEach(() => void vi.stubEnv("HUB_PUBLIC_KEY", HUB_PUBLIC_KEY));
  afterEach(() => vi.unstubAllEnvs());

  it("reads a genuine one", () => {
    expect(readPass(pass({ email: " Sam@Example.com ", next: "/x?y=1" }), "signin")).toEqual({ hub: "https://hub.example.com", email: "sam@example.com", next: "/x?y=1" });
  });

  it("refuses anything else", () => {
    const old = Math.floor(Date.now() / 1000) - 600;
    const altered = pass({ email: "owner@example.com" }).split(".")[0] + "." + pass().split(".")[1];
    const bad: Record<string, unknown> = {
      "another key": pass({}, crypto.generateKeyPairSync("ed25519").privateKey),
      "another app": pass({ aud: "orders" }),
      "the other use": pass({ use: "summary" }),
      expired: pass({ iat: old, exp: old + 60 }),
      "not started": pass({ iat: old + 5000, exp: old + 5060 }),
      "too long-lived": pass({ exp: old + 90_000 }),
      "no email": pass({ email: "" }),
      "a newer version": pass({ v: 2 }),
      altered,
      unsigned: pass().split(".")[0],
      "a third part": pass() + ".x",
      empty: "",
      missing: null,
    };
    for (const [name, token] of Object.entries(bad)) expect(readPass(token, "signin"), name).toBeNull();
  });

  it("is off without the key", () => {
    vi.stubEnv("HUB_PUBLIC_KEY", "");
    expect(readPass(pass(), "signin")).toBeNull();
  });

  it("never lands off this site", () => {
    for (const bad of ["//evil.example", "https://evil.example", "/\\evil.example", "/..//evil.example", "x", "/a\nb", undefined]) expect(hubPath(bad)).toBe("/");
  });

  it("reads a bearer header", () => {
    expect(bearer("Bearer abc.def")).toBe("abc.def");
    expect(bearer("Basic abc")).toBeNull();
    expect(bearer(null)).toBeNull();
  });
});
