/*
  Where signed-out people go when God's Chai Hub is the sign-in. HUB_URL turns it on;
  without it, or if it isn't an https address, this app's own sign-in page is used.
  Runs in the middleware, so nothing here may need Node.
*/
const APP = "tasks";

/** This app's own form, whatever HUB_URL says: the way in if the hub is down. */
export const OWN_LOGIN = "/login?own=1";

function hubOrigin(value: string | undefined): string | null {
  try {
    const url = new URL(value || "");
    return url.protocol === "https:" || url.hostname === "localhost" ? url.origin : null;
  } catch {
    return null;
  }
}

/** The hub address that signs someone in and brings them back to `next`, or null when the hub isn't the sign-in. */
export function hubOpen(next: string, hubUrl = process.env.HUB_URL): string | null {
  const hub = hubOrigin(hubUrl);
  return hub && `${hub}/#/open/${APP}${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}`;
}

/**
  Where a visit to /login goes instead, or null to show the form. Signing out lands on /login, so
  without a `next` it goes to the hub's folder: opening the app from there would sign straight back in.
*/
export function hubInsteadOfLogin(params: URLSearchParams, hubUrl = process.env.HUB_URL): string | null {
  if (params.has("own") || params.has("error")) return null;
  const next = params.get("next");
  if (next) return hubOpen(next, hubUrl);
  const hub = hubOrigin(hubUrl);
  return hub && `${hub}/`;
}
