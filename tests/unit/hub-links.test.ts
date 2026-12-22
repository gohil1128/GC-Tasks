import { describe, expect, it } from "vitest";
import { hubInsteadOfLogin, hubOpen } from "@/modules/hub/links";

const HUB = "https://hub.example.com";
const login = (query: string, hub: string | undefined = HUB) => hubInsteadOfLogin(new URLSearchParams(query), hub);

describe("the hub as the sign-in", () => {
  it("sends someone signed out to the hub, and says where to come back to", () => {
    expect(hubOpen("/", HUB)).toBe(`${HUB}/#/open/tasks`);
    expect(hubOpen("/a?b=1&c", HUB)).toBe(`${HUB}/#/open/tasks?next=%2Fa%3Fb%3D1%26c`);
    expect(login("next=%2Fsettings")).toBe(`${HUB}/#/open/tasks?next=%2Fsettings`);
  });

  it("goes to the folder after signing out, so it doesn't sign straight back in", () => {
    expect(login("")).toBe(`${HUB}/`);
  });

  it("keeps this app's own form reachable, and shows sign-in errors on it", () => {
    expect(login("own=1")).toBeNull();
    expect(login("error=AccessDenied")).toBeNull();
  });

  it("is off without a usable hub address", () => {
    for (const hub of ["", "hub.example.com", "http://hub.example.com", "javascript:alert(1)"]) {
      expect(hubOpen("/", hub), hub).toBeNull();
      expect(login("next=%2F", hub), hub).toBeNull();
    }
  });
});
