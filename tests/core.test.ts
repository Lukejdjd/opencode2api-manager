import { test, expect } from "bun:test";
import {
  mergeCatalog,
  newer,
  assetName,
  validateArchiveEntries,
  parseConfig,
  pruneLocalFavorites,
} from "../service/core";
const config =
  "// keep this comment\n" +
  JSON.stringify({
    plugins: ["mine"],
    providers: {
      other: { models: {} },
      opencode2api: {
        settings: { baseURL: "http://127.0.0.1:8080/v1" },
        models: {
          old: {
            name: "My Name",
            variants: [{ id: "high" }],
            limit: { context: 10 },
            disabled: true,
          },
          gone: { name: "Keep" },
          redirect: { modelID: "private-id", limit: { context: 999 } },
        },
      },
    },
  });
test("sync removes stale entries and preserves available overrides, aliases and other providers", () => {
  const rows = [
    {
      id: "old",
      context_window: 200,
      max_output: 20,
      metadata: { tool_call: true, input_modalities: ["text", "image"] },
    },
    { id: "new", context_window: 500 },
    { id: "redirect", context_window: 1 },
  ];
  const result = mergeCatalog(config, rows);
  const c = parseConfig(result.text);
  const x = c.providers.opencode2api.models;
  expect(result.text).toContain("// keep this comment");
  expect(c.plugins).toEqual(["mine"]);
  expect(c.providers.other).toEqual({ models: {} });
  expect(x.old.name).toBe("My Name");
  expect(x.old.variants).toEqual([{ id: "high" }]);
  expect(x.old.disabled).toBe(true);
  expect(x.old.limit.context).toBe(200);
  expect(x.gone).toBeUndefined();
  expect(result.removed).toEqual(["gone"]);
  expect(x.redirect.limit.context).toBe(999);
  expect(result.added).toEqual(["new"]);
  expect(x.new.modelID).toBe("new");
  expect(
    mergeCatalog(result.text, rows).text,
  ).toBe(result.text);
});
test("v1 config uses v1 capabilities", () => {
  const c = {
    provider: {
      opencode2api: {
        options: { baseURL: "http://127.0.0.1:8080/v1" },
        models: { retired: { name: "Retired" } },
      },
    },
  };
  const merged = mergeCatalog(JSON.stringify(c), [
      { id: "m", metadata: { tool_call: true, input_modalities: ["text"] } },
    ]);
  expect(merged.removed).toEqual(["retired"]);
  const models = parseConfig(merged.text).provider.opencode2api.models;
  expect(models.retired).toBeUndefined();
  const x = models.m;
  expect(x.tool_call).toBe(true);
  expect(x.modalities.input).toEqual(["text"]);
  expect(x.capabilities).toBeUndefined();
});
test("empty or malformed discovery is refused", () => {
  expect(() => mergeCatalog(config, [])).toThrow();
  expect(() => mergeCatalog(config, [{}])).toThrow();
  expect(() => mergeCatalog("{}", [{ id: "x" }])).toThrow();
  expect(() => parseConfig("{bad")).toThrow();
});
test("friendly labels migrate raw IDs and follow upstream renames without overwriting custom names", () => {
  const text = JSON.stringify({
    providers: { opencode2api: {
      settings: { baseURL: "http://127.0.0.1:8080/v1" },
      models: { m: { name: "m", variants: [{ id: "high" }] }, custom: { name: "My preferred label" } },
    } },
  });
  const first = mergeCatalog(text, [{ id: "m", name: "Model One" }, { id: "custom", name: "Official label" }]);
  const firstModels = parseConfig(first.text).providers.opencode2api.models;
  expect(firstModels.m.name).toBe("Model One");
  expect(firstModels.custom.name).toBe("My preferred label");
  const renamed = mergeCatalog(first.text, [{ id: "m", name: "Model Two" }, { id: "custom", name: "Official label" }], first.managedNames);
  const models = parseConfig(renamed.text).providers.opencode2api.models;
  expect(models.m.name).toBe("Model Two");
  expect(models.m.variants).toEqual([{ id: "high" }]);
  // Metadata is written before config. Either side of a failed write remains recognizable.
  expect(parseConfig(mergeCatalog(first.text, [{ id: "m", name: "Model Three" }], renamed.managedNames).text).providers.opencode2api.models.m.name).toBe("Model Three");
  const custom = first.text.replace('"Model One"', '"My custom model"');
  expect(parseConfig(mergeCatalog(custom, [{ id: "m", name: "Model Two" }], first.managedNames).text).providers.opencode2api.models.m.name).toBe("My custom model");
  expect(parseConfig(mergeCatalog(renamed.text, [{ id: "m" }], renamed.managedNames).text).providers.opencode2api.models.m.name).toBe("Model Two");
});
test("favorite cleanup removes only unavailable local refs and preserves other providers", () => {
  const local = (modelID: string) => ({ providerID: "opencode2api", modelID });
  const refs = [local("gone"), { providerID: "opencode", modelID: "gone" }, local("current"), local("alias")];
  const original = "// keep comment\n" + JSON.stringify({ favoriteModels: refs, defaultModel: "custom/m", plugins: ["keep"] });
  const result = pruneLocalFavorites(original, new Set(["current", "alias"]), false);
  expect(result.removed).toEqual(["gone"]);
  expect(result.text).toContain("// keep comment");
  expect(parseConfig(result.text)).toEqual({ favoriteModels: refs.slice(1), defaultModel: "custom/m", plugins: ["keep"] });
  expect(pruneLocalFavorites(result.text, new Set(["current", "alias"]), false).text).toBe(result.text);
  expect(() => pruneLocalFavorites(original, new Set(), false)).toThrow("favorites preserved");
});

test("favorite cleanup honors profile schema, surfaces, and monotonic timestamps", () => {
  const stale = [{ providerID: "opencode2api", modelID: "gone" }];
  const other = [{ providerID: "openai", modelID: "gone" }];
  const doc = { version: 1, fields: {
    favoriteModels: { value: stale, updatedAt: 200, surfaces: {
      desktop: { value: [...stale, ...other], updatedAt: 300 },
    } },
    defaultModel: { value: "keep", updatedAt: 100 },
  } };
  const result = pruneLocalFavorites(JSON.stringify(doc), new Set(["current"]), true, 150);
  const saved = parseConfig(result.text);
  expect(saved.fields.favoriteModels.value).toEqual([]);
  expect(saved.fields.favoriteModels.updatedAt).toBe(201);
  expect(saved.fields.favoriteModels.surfaces.desktop.value).toEqual(other);
  expect(saved.fields.favoriteModels.surfaces.desktop.updatedAt).toBe(301);
  expect(saved.fields.defaultModel).toEqual(doc.fields.defaultModel);
  expect(result.removed).toEqual(["gone"]);
  const unknown = JSON.stringify({ ...doc, version: 2 });
  expect(pruneLocalFavorites(unknown, new Set(["current"]), true).text).toBe(unknown);
});
test("versions compare numerically and reject prereleases", () => {
  expect(newer("v1.4.10", "v1.4.7")).toBe(true);
  expect(newer("v1.5.0", "v1.4.99")).toBe(true);
  expect(newer("v1.3.99", "v1.4.7")).toBe(false);
  expect(newer("v1.4.7", "v1.4.7")).toBe(false);
  expect(newer("v1.5.0-beta", "v1.4.7")).toBe(false);
});
test("official platform assets for macOS, Windows and Linux", () => {
  expect(assetName("win32", "x64", "v1.4.7")).toBe(
    "opencode2api_v1.4.7_windows_amd64.zip",
  );
  expect(assetName("darwin", "arm64", "v1.4.7")).toBe(
    "opencode2api_v1.4.7_darwin_arm64.tar.gz",
  );
  expect(assetName("darwin", "x64", "v1.4.7")).toContain("darwin_amd64");
  expect(assetName("linux", "x64", "v1.4.7")).toContain("linux_amd64");
  expect(() => assetName("win32", "arm64", "v1.4.7")).toThrow();
});
test("archive traversal is blocked for Windows and Unix paths", () => {
  for (const p of [
    "../bad",
    "/bad",
    "C:\\bad",
    "folder\\..\\bad",
    "folder/../../bad",
  ])
    expect(() => validateArchiveEntries([p])).toThrow();
  expect(() =>
    validateArchiveEntries(["folder/opencode2api", "folder/readme.md"]),
  ).not.toThrow();
});
