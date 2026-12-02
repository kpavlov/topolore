/** The hash takes precedence, as it does for existing share links. */
export function route(url: URL) {
  const hash = new URLSearchParams(url.hash.slice(1));
  const get = (key: string) => hash.get(key) ?? url.searchParams.get(key);
  const infra = get("infra");
  const src = get("src");
  return { infra, src: infra ? null : src, sample: infra || src ? null : (get("sample") ?? "platform"), stream: get("stream") ?? get("events") };
}

function without(url: URL, keys: string[]): URL {
  const next = new URL(url);
  const hash = new URLSearchParams(next.hash.slice(1));
  for (const key of keys) {
    next.searchParams.delete(key);
    hash.delete(key);
  }
  next.hash = hash.toString();
  return next;
}

export function sourceRoute(url: URL, kind: "sample" | "src", value: string): URL {
  const next = without(url, ["sample", "src", "infra", "stream", "events"]);
  next.searchParams.set(kind, value);
  return next;
}

export function streamRoute(url: URL, value: string): URL {
  const next = without(url, ["stream", "events"]);
  if (value) next.searchParams.set("stream", value);
  return next;
}

/** Inside a frame. A parent that cannot be read is still a parent. */
export function framed(win: { self: unknown; top: unknown } = window): boolean {
  try {
    return win.self !== win.top;
  } catch {
    return true;
  }
}

/** `embed`: the diagram and little else. On by itself inside a frame; `embed=0` or `embed=false` turns it off, plain `embed` forces it on. */
export function embedded(url: URL, inFrame: boolean): boolean {
  const value = new URLSearchParams(url.hash.slice(1)).get("embed") ?? url.searchParams.get("embed");
  return value === null ? inFrame : value !== "0" && value !== "false";
}

/** The same link as a full page. */
export const fullRoute = (url: URL): URL => without(url, ["embed"]);
