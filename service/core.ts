import {
  parse,
  modify,
  applyEdits,
  type ParseError,
} from "jsonc-parser/lib/esm/main.js";
export const REPO = "jasonxu114514/opencode2api";
export function parseConfig(text: string): any {
  const errors: ParseError[] = [];
  const data = parse(text, errors, { allowTrailingComma: true });
  if (errors.length || !data || typeof data !== "object" || Array.isArray(data))
    throw new Error("Configuration is not a valid JSON object.");
  return data;
}
export function edit(text: string, path: (string | number)[], value: unknown) {
  return applyEdits(
    text,
    modify(text, path, value, {
      formattingOptions: { insertSpaces: true, tabSize: 2 },
    }),
  );
}
export function newer(latest: string, current: string) {
  const version = (s: string) =>
    /^v?(\d+)\.(\d+)\.(\d+)$/.exec(s)?.slice(1).map(Number);
  const a = version(latest),
    b = version(current);
  return (
    !!a &&
    !!b &&
    a.some((v, i) => v > b[i]! && a.slice(0, i).every((x, j) => x === b[j]))
  );
}
export function assetName(platform: string, arch: string, tag: string) {
  if (!/^v\d+\.\d+\.\d+$/.test(tag))
    throw new Error("Only stable version tags are supported.");
  if (
    !["darwin", "win32", "linux"].includes(platform) ||
    !["arm64", "x64"].includes(arch)
  )
    throw new Error("Unsupported platform/architecture.");
  if (platform === "win32" && arch !== "x64")
    throw new Error(
      "Windows ARM64 requires an x64 Node runtime (upstream publishes Windows x64).",
    );
  return `opencode2api_${tag}_${platform === "win32" ? "windows" : platform}_${arch === "x64" ? "amd64" : "arm64"}.${platform === "win32" ? "zip" : "tar.gz"}`;
}
export function mergeCatalog(text: string, rows: any[], previousNames: Record<string, string[]> = {}) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 10000)
    throw new Error("Empty or invalid catalog; existing models preserved.");
  const c = parseConfig(text);
  const key = c.providers?.opencode2api
    ? "providers"
    : c.provider?.opencode2api
      ? "provider"
      : null;
  if (!key)
    throw new Error(
      "Add an opencode2api provider in OpenCode/OpenChamber first.",
    );
  const p = c[key].opencode2api;
  const url = p.settings?.baseURL ?? p.options?.baseURL;
  if (url?.replace(/\/$/, "") !== "http://127.0.0.1:8080/v1")
    throw new Error(
      "Only the local opencode2api provider at port 8080 is supported.",
    );
  let result = text;
  const added: string[] = [];
  const managedNames: Record<string, string[]> = {};
  for (const row of rows) {
    if (!row || typeof row.id !== "string" || !row.id.trim())
      throw new Error("Invalid model entry; no changes saved.");
    const id = row.id,
      prior = p.models?.[id];
    if (prior && (prior.modelID ?? prior.id ?? id) !== id) continue;
    const m = structuredClone(
      prior ?? (key === "providers" ? { modelID: id, name: id } : { name: id }),
    );
    const tracked = Array.isArray(previousNames[id])
      ? previousNames[id]!.filter((name) => typeof name === "string")
      : [];
    const friendlyName = typeof row.name === "string" && row.name.trim()
      ? row.name.trim()
      : null;
    if (!prior?.name || prior.name === id || tracked.includes(prior.name)) {
      if (friendlyName) m.name = friendlyName;
      managedNames[id] = [...new Set([...tracked, m.name].filter((name) => typeof name === "string"))];
    } else if (tracked.length) {
      managedNames[id] = tracked;
    }
    if (!prior) added.push(id);
    for (const [source, dest] of [
      ["context_window", "context"],
      ["max_input", "input"],
      ["max_output", "output"],
    ]) {
      const n = row[source!] ?? row.metadata?.[source!];
      if (Number.isSafeInteger(n) && n > 0) (m.limit ??= {})[dest!] = n;
    }
    const meta = row.metadata ?? {};
    if (key === "providers") {
      if (typeof meta.tool_call === "boolean")
        (m.capabilities ??= {}).tools = meta.tool_call;
      for (const [source, dest] of [
        ["input_modalities", "input"],
        ["output_modalities", "output"],
      ]) {
        const values = meta[source!];
        if (
          Array.isArray(values) &&
          values.length &&
          values.every((x) => typeof x === "string")
        )
          (m.capabilities ??= {})[dest!] = values;
      }
    } else {
      if (typeof meta.tool_call === "boolean") m.tool_call = meta.tool_call;
      for (const [source, dest] of [
        ["input_modalities", "input"],
        ["output_modalities", "output"],
      ]) {
        const values = meta[source!];
        if (
          Array.isArray(values) &&
          values.length &&
          values.every((x) => typeof x === "string")
        )
          (m.modalities ??= {})[dest!] = values;
      }
    }
    // Edit individual fields to retain comments on custom fields and names.
    for (const [field, value] of Object.entries(m)) {
      if (JSON.stringify(prior?.[field]) !== JSON.stringify(value))
        result = edit(
          result,
          [key, "opencode2api", "models", id, field],
          value,
        );
    }
  }
  const available = new Set(rows.map((row) => row.id));
  const removed: string[] = [];
  for (const [id, model] of Object.entries<any>(p.models ?? {})) {
    // Explicit aliases are user configuration. Only prune direct catalog entries.
    if ((model?.modelID ?? model?.id ?? id) !== id || available.has(id)) continue;
    result = edit(result, [key, "opencode2api", "models", id], undefined);
    removed.push(id);
  }
  return {
    text: result,
    added,
    removed,
    managedNames,
    count: Object.keys(parseConfig(result)[key].opencode2api.models).length,
  };
}
export function validateArchiveEntries(entries: string[]) {
  for (const name of entries) {
    if (
      !name ||
      name.startsWith("/") ||
      /^[A-Za-z]:/.test(name) ||
      name.replaceAll("\\", "/").split("/").includes("..")
    )
      throw new Error("Unsafe archive path.");
  }
}

export function pruneLocalFavorites(text: string, available: Set<string>, preferences: boolean, now = Date.now()) {
  if (!available.size) throw new Error("Empty model catalog; favorites preserved.");
  const doc = parseConfig(text);
  const removed = new Set<string>();
  let result = text;
  const update = (refs: any, location: string[], stamp?: number) => {
    if (!Array.isArray(refs)) return;
    const keep = refs.filter((ref: any) => {
      if (ref?.providerID !== "opencode2api" || typeof ref.modelID !== "string" || available.has(ref.modelID))
        return true;
      removed.add(ref.modelID);
      return false;
    });
    if (keep.length === refs.length) return;
    result = edit(result, location, keep);
    if (preferences)
      result = edit(result, [...location.slice(0, -1), "updatedAt"],
        Math.max(now, Number.isFinite(stamp) ? stamp! + 1 : now));
  };
  if (preferences) {
    if (doc.version !== 1 || !doc.fields || typeof doc.fields !== "object")
      return { text, removed: [] as string[] };
    const entry = doc.fields.favoriteModels;
    update(entry?.value, ["fields", "favoriteModels", "value"], entry?.updatedAt);
    for (const [surface, own] of Object.entries<any>(entry?.surfaces ?? {}))
      update(own?.value, ["fields", "favoriteModels", "surfaces", surface, "value"], own?.updatedAt);
  } else {
    update(doc.favoriteModels, ["favoriteModels"]);
  }
  return { text: result, removed: [...removed] };
}
