import { test, expect, beforeAll, afterAll } from "bun:test";
import { readFile, writeFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";
import { matchForkDeclarations } from "../service/fork-verification";
import { forkInspector } from "../service/fork-inspector";
import { patchForkSource } from "../service/manager";

const exec = promisify(execFile);
const go = process.env.OPENCODE2API_TEST_GO ?? "go";
const identity = "internal/identity/request.go";
const upstream = "internal/gateway/upstream.go";
const fixture = async (name: string): Promise<Record<string, string>> =>
  JSON.parse(await readFile(new URL("./fixtures/" + name, import.meta.url), "utf8"));
let dir: string;
let inspector: string;

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "manager-function-test-"));
  const source = path.join(dir, "inspector.go");
  await writeFile(source, forkInspector);
  inspector = path.join(dir, process.platform === "win32" ? "inspector.exe" : "inspector");
  await exec(go, ["build", "-buildvcs=false", "-o", inspector, source], { timeout: 60000, windowsHide: true });
}, 65000);

afterAll(async () => {
  if (dir) await rm(dir, { recursive: true, force: true });
});

async function inspect(files: Record<string, string>) {
  const root = await mkdtemp(path.join(dir, "source-"));
  for (const relative of [identity, upstream]) {
    const file = path.join(root, relative);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, files[relative] ?? "");
  }
  const result = await exec(inspector, [root], { timeout: 10000, windowsHide: true });
  return JSON.parse(result.stdout) as Record<string, string>;
}

test("v1.5.0, v1.5.1 and v1.5.2 qualify without new version fingerprints", async () => {
  for (const file of ["fork-routing.json", "fork-routing-v1.5.1.json", "fork-routing-v1.5.2.json"])
    expect(matchForkDeclarations(await inspect(await fixture(file)))).toBe("v1.5.0");
}, 15000);

test("unrelated functions and comments do not invalidate compatibility", async () => {
  const files = await fixture("fork-routing-v1.5.2.json");
  files[upstream] += '\nfunc unrelatedManagerFixture() string { return "}" }\n';
  files[identity] = "// unrelated comment\n" + files[identity];
  expect(matchForkDeclarations(await inspect(files))).toBe("v1.5.0");
});

test("identity selection and outgoing header changes are rejected", async () => {
  for (const [file, from, to] of [
    [identity, 'r.Header.Get("x-opencode-session"),', 'r.Header.Get("another-session"),'],
    [identity, 'func isOfficialSessionID(signal string) bool {', 'func isOfficialSessionID(signal string) bool { signal = ""\n'],
    [upstream, 'header.Set("x-opencode-session", rootSession)', 'header.Set("x-opencode-session", childSession)'],
  ] as const) {
    const files = await fixture("fork-routing-v1.5.2.json");
    expect(files[file]).toContain(from);
    files[file] = files[file]!.replace(from, to);
    const actual = await inspect(files);
    expect(() => matchForkDeclarations(actual)).toThrow("needs patch review");
  }
}, 15000);

test("missing or duplicate declarations cannot qualify", async () => {
  const files = await fixture("fork-routing-v1.5.2.json");
  await expect(inspect({ ...files, [upstream]: "package gateway\n" })).rejects.toThrow();
  await expect(inspect({ ...files, [upstream]: files[upstream] + "\nfunc setV2Headers() {}\n" })).rejects.toThrow();
  expect(() => matchForkDeclarations({})).toThrow("needs patch review");
});

test("patch insertion stays within the reviewed identity function", async () => {
  const files = await fixture("fork-routing-v1.5.2.json");
  const original = files[identity]!.replace(/\r\n/g, "\n");
  const withUnrelated = original.replace("func DeriveRequestIDs", 'func unrelated() { signal := ""; if signal == "" {} }\n\nfunc DeriveRequestIDs');
  for (const mac of [true, false])
    expect(patchForkSource(withUnrelated, mac, "/tmp/settings.json")).toContain("A fork can keep its own stable upstream affinity.");
  const patched = patchForkSource(original.replace(/\n/g, "\r\n"), false, "");
  expect(() => patchForkSource(patched, false, "")).toThrow("needs patch review");
  expect(() => patchForkSource(original.replace('r.Header.Get("x-opencode-session"),', 'r.Header.Get("changed"),'), false, "")).toThrow("needs patch review");
});
