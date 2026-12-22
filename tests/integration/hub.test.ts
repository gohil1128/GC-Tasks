import crypto from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { colorForSeed } from "@/lib/colors";
import { GET } from "@/app/api/hub/summary/route";

/*
  What God's Chai Hub is told about somebody's tasks, against a real Postgres.
  Empties every table between tests, so it only runs against a test database.
*/
const enabled = (process.env.DATABASE_URL ?? "").includes("test");

const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
const HUB_PUBLIC_KEY = publicKey.export({ format: "der", type: "spki" }).toString("base64url");
/** A pass as the hub signs it. Overrides make the bad ones. */
function pass(over: Record<string, unknown> = {}, key = privateKey) {
  const iat = Math.floor(Date.now() / 1000);
  const claims = { v: 1, iss: "https://hub.example.com", aud: "tasks", use: "signin", email: "sam@example.com", iat, exp: iat + 60, ...over };
  const body = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return body + "." + crypto.sign(null, Buffer.from(body), key).toString("base64url");
}

const ask = async (over: Record<string, unknown> = {}) => {
  const res = await GET(new Request("http://localhost/api/hub/summary", { headers: { authorization: `Bearer ${pass({ use: "summary", ...over })}` } }));
  return { status: res.status, body: await res.json() };
};
const reset = () => prisma.$executeRawUnsafe(`TRUNCATE "Activity", "Comment", "ChecklistItem", "TaskLabel", "TaskAssignee", "Task", "Label", "LoginAttempt", "BoardRevision", "User" RESTART IDENTITY CASCADE`);
const makeUser = (name: string, over: { active?: boolean; mustChangePassword?: boolean; role?: "OWNER" | "STAFF" } = {}) =>
  prisma.user.create({ data: { email: `${name}@example.com`, name, role: "STAFF", passwordHash: "x", color: colorForSeed(name), ...over } });
const day = (offset: number) => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Regina" }).format(new Date());
  return new Date(new Date(`${today}T00:00:00Z`).getTime() + offset * 86_400_000);
};

describe.skipIf(!enabled)("hub summary (integration)", () => {
  beforeEach(async () => {
    await reset();
    vi.stubEnv("HUB_PUBLIC_KEY", HUB_PUBLIC_KEY);
    vi.stubEnv("BUSINESS_TIMEZONE", "America/Regina");
  });
  afterEach(() => vi.unstubAllEnvs());
  afterAll(async () => { if (enabled) await reset(); await prisma.$disconnect(); });

  it("counts this person's open tasks, late ones first", async () => {
    const sam = await makeUser("sam");
    const kit = await makeUser("kit");
    const task = (title: string, who: string | null, over = {}) =>
      prisma.task.create({ data: { title, position: 1, createdById: sam.id, updatedById: sam.id, ...(who ? { assignees: { create: { userId: who } } } : {}), ...over } });
    const late = await task("Order cups", sam.id, { dueDate: day(-1) });
    await task("Clean kettle", sam.id, { dueDate: day(0) });
    await task("Someday", sam.id, { dueDate: day(5) });
    await task("Finished", sam.id, { dueDate: day(-3), status: "DONE" });
    await task("Archived", sam.id, { dueDate: day(-3), archivedAt: new Date() });
    await task("Kit's job", kit.id, { dueDate: day(-1) });
    await task("Up for grabs", null);

    const { status, body } = await ask();
    expect(status).toBe(200);
    expect(body.stats.map((s: { label: string; value: number }) => [s.label, s.value])).toEqual([["My open tasks", 3], ["Due or late", 2], ["Unclaimed", 1]]);
    expect(body.attention.map((a: { title: string; urgent: boolean }) => [a.title, a.urgent])).toEqual([["Order cups", true], ["Clean kettle", false]]);
    expect(body.attention[0].path).toBe(`/?task=${late.id}`);
  });

  it("shows nothing until a handed-over password is changed", async () => {
    await makeUser("sam", { mustChangePassword: true });
    const { body } = await ask();
    expect(body.stats).toEqual([]);
    expect(body.attention).toHaveLength(1);
  });

  it("refuses a deactivated account, a stranger and a sign-in pass", async () => {
    await makeUser("sam", { active: false });
    expect((await ask()).status).toBe(403);
    expect((await ask({ email: "nobody@example.com" })).status).toBe(403);
    expect((await ask({ use: "signin" })).status).toBe(401);
  });

  it("is off without the key", async () => {
    vi.stubEnv("HUB_PUBLIC_KEY", "");
    expect((await ask()).status).toBe(503);
  });
});
