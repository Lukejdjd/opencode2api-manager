// Use Go's parser so comments, raw strings and nested braces cannot change
// which declarations the compatibility guard examines.
export const forkInspector = String.raw`package main

import (
 "bytes"
 "crypto/sha256"
 "encoding/json"
 "fmt"
 "go/ast"
 "go/format"
 "go/parser"
 "go/scanner"
 "go/token"
 "os"
 "path/filepath"
)

func main() {
 if err := inspect(); err != nil { fmt.Fprintln(os.Stderr, err); os.Exit(1) }
}

func inspect() error {
 required := map[string][]string{
  "internal/identity/request.go": {
   "RequestIDs", "DeriveRequestIDs", "scopedSessionID", "CanonicalSessionID",
   "isOfficialSessionID", "canonicalSessionPattern", "descendingTimePartPattern",
   "sessionTimestampWindow", "descendingTimePart", "base62Alphabet", "base62Fixed",
   "bootNonce", "mintBootNonce", "RandomID", "RandomProjectID",
   "claudeCodeSessionPattern", "claudeCodeSessionID", "conversationSeed", "firstUserTurn",
  },
  "internal/gateway/upstream.go": {"setV1Headers", "setV2Headers"},
 }
 result := map[string]string{}
 for relative, names := range required {
  wanted := map[string]bool{}
  for _, name := range names { wanted[name] = true }
  fs := token.NewFileSet()
  file, err := parser.ParseFile(fs, filepath.Join(os.Args[1], relative), nil, 0)
  if err != nil { return err }
  add := func(name string, node ast.Node) error {
   if !wanted[name] { return nil }
   key := relative + "#" + name
   if _, ok := result[key]; ok { return fmt.Errorf("duplicate declaration: %s", key) }
   var rendered bytes.Buffer
   if err := format.Node(&rendered, fs, node); err != nil { return err }
   var scan scanner.Scanner
   scan.Init(token.NewFileSet().AddFile("", -1, rendered.Len()), rendered.Bytes(), nil, 0)
   tokens := []string{}
   for { _, kind, value := scan.Scan(); if kind == token.EOF { break }; tokens = append(tokens, kind.String(), value) }
   if scan.ErrorCount != 0 { return fmt.Errorf("invalid declaration: %s", key) }
   encoded, err := json.Marshal(tokens)
   if err != nil { return err }
   result[key] = fmt.Sprintf("%x", sha256.Sum256(encoded))
   return nil
  }
  for _, decl := range file.Decls {
   switch d := decl.(type) {
   case *ast.FuncDecl:
    if d.Recv == nil { if err := add(d.Name.Name, d); err != nil { return err } }
   case *ast.GenDecl:
    for _, spec := range d.Specs {
     switch s := spec.(type) {
     case *ast.TypeSpec:
      if err := add(s.Name.Name, s); err != nil { return err }
     case *ast.ValueSpec:
      for _, name := range s.Names { if err := add(name.Name, s); err != nil { return err } }
     }
    }
   }
  }
  for name := range wanted {
   if _, ok := result[relative+"#"+name]; !ok { return fmt.Errorf("missing declaration: %s#%s", relative, name) }
  }
 }
 return json.NewEncoder(os.Stdout).Encode(result)
}
`;
