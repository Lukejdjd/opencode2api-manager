import { createHash } from "node:crypto";
import manifest from "./fork-function-manifest";

export function matchForkDeclarations(actual: Record<string, string>) {
  const keys = Object.keys(manifest["v1.5.0"]);
  if (Object.keys(actual).length === keys.length &&
      keys.every(key => actual[key] === manifest["v1.5.0"][key as keyof typeof manifest["v1.5.0"]]))
    return "v1.5.0";
  throw new Error("This gateway version needs patch review. A required identity or header declaration changed.");
}

// Keep the textual insertion constrained to the reviewed function as well.
export function verifyForkPatchSite(source: string) {
  const normalized = source.replace(/\r\n/g, "\n");
  const declaration = normalized.match(/^func DeriveRequestIDs\([\s\S]*?^}/m)?.[0];
  if (!declaration || createHash("sha256").update(declaration).digest("hex") !==
      "5e0b966c62b8d8de875806288c370e5bff432f1f95308212e5d8f61c739db189")
    throw new Error("This gateway version needs patch review. The patch insertion function changed.");
}

export const forkBehaviorTest = `package identity

import (
  "net/http/httptest"
  "testing"
)

func TestManagerForkAffinity(t *testing.T) {
  parent := CanonicalSessionID("manager-parent")
  fork := CanonicalSessionID("manager-fork")
  for _, tc := range []struct { name, enabled, parentHeader, want string }{
    {"fork", "1", "", fork},
    {"disabled", "0", "", parent},
    {"subagent", "1", "x-parent-session-id", parent},
    {"opencode-subagent", "1", "x-opencode-parent-session-id", parent},
  } {
    t.Run(tc.name, func(t *testing.T) {
      t.Setenv("OPENCODE2API_INDEPENDENT_FORK_AFFINITY", tc.enabled)
      r := httptest.NewRequest("POST", "/", nil)
      r.Header.Set("x-opencode-session", parent)
      r.Header.Set("x-opencode-session-id", fork)
      if tc.parentHeader != "" { r.Header.Set(tc.parentHeader, parent) }
      first := DeriveRequestIDs(r, map[string]any{}, "manager")
      second := DeriveRequestIDs(r, map[string]any{}, "manager")
      if first.Session != tc.want || second.Session != tc.want {
        t.Fatalf("unexpected affinity: %s / %s; want %s", first.Session, second.Session, tc.want)
      }
    })
  }
}
`;

export const forkHeaderTest = `package gateway

import (
 "net/http"
 "testing"
 "opencode2api/internal/identity"
 wire "opencode2api/internal/protocol"
)

func TestManagerForkHeaders(t *testing.T) {
 parent := identity.CanonicalSessionID("manager-parent")
 fork := identity.CanonicalSessionID("manager-fork")
 for _, protocol := range []wire.Protocol{wire.Chat, wire.Responses, wire.Anthropic} {
  ids := identity.RequestIDs{Session: fork, ChildSession: fork}
  for _, v2 := range []bool{false, true} {
   header := http.Header{}
   if v2 { setV2Headers(header, protocol, ids) } else { setV1Headers(header, protocol, nil, ids) }
   if header.Get("x-opencode-session") != fork || header.Get("x-opencode-session-id") != fork {
    t.Fatal("fork identity was not preserved in outgoing headers")
   }
  }
  header := http.Header{}
  setV2Headers(header, protocol, identity.RequestIDs{Session: parent, ChildSession: fork, ParentSession: parent})
  if header.Get("x-opencode-session") != parent || header.Get("x-opencode-session-id") != fork {
   t.Fatal("subagent parent affinity was not preserved")
  }
 }
}
`;
