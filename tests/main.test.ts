import { test } from "node:test"
import assert from "node:assert/strict"
import z from "zod"
import * as path from "path"
import { fileURLToPath } from "url"
import { type ConfigParams, packageRoot, toConfig } from "../src/config.js"
import {
  manifest,
  schemaVersionOf,
  toElmModuleName,
  toElmModuleSegment,
  toRunPropsEntries,
  toSchemaVersionsModule,
  toSerializable,
} from "../src/main.js"
import corpus from "./corpus.config.js"

// the package root, derived the same way config.ts derives it — tests/ → ..
const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

test("toConfig locates the generator at <package>/codegen, independent of caller root", () => {
  // the unlock for external use: a caller rooting inputs in another repo must still
  // find typewriter's own codegen/ project.
  const cfg = toConfig({ root: "/somewhere/else", sections: {} })
  assert.equal(cfg.elmCodegenConfig.cwd, path.join(packageRoot, "codegen"))
})

test("toConfig roots the debug workdir at the caller's root", () => {
  const cfg = toConfig({ root: "/somewhere/else", sections: {} })
  assert.equal(cfg.workdirPath, path.join("/somewhere/else", ".typewriter"))
})

test("toConfig defaults root to '.' when absent", () => {
  const cfg = toConfig({ sections: {} })
  assert.equal(cfg.root, ".")
})

test("toRunPropsEntries emits one RunProps per (section × input path)", () => {
  const params: ConfigParams = {
    root: "/app",
    sections: {
      models: {
        relativeInputPaths: ["a/schemas.ts", "b/schemas.ts"],
        relativeOutdir: "out/elm",
        outputModuleNamespace: ["Api", "Gen"],
      },
    },
  }

  const entries = toRunPropsEntries(toConfig(params))

  assert.equal(entries.length, 2)
  assert.deepEqual(
    entries.map((e) => e.label),
    ["models", "models"],
  )
  // root is resolved to absolute; outputs stay as the caller's relativeOutdir
  assert.equal(entries[0].inputPath, path.join("/app", "a/schemas.ts"))
  assert.equal(entries[1].inputPath, path.join("/app", "b/schemas.ts"))
  assert.equal(entries[0].elmCodegenConfig.outdir, "out/elm")
  assert.deepEqual(entries[0].outputModuleNamespace, ["Api", "Gen"])
  assert.equal(
    entries[0].zodAstOutputPath,
    path.join("/app", ".typewriter", "models", "a/schemas.json"),
  )
  assert.equal(
    entries[0].manifestPath,
    path.join("/app", ".typewriter", "models", "a/schemas.manifest.json"),
  )
})

test("toRunPropsEntries keys the workdir by section, so sections sharing an input don't share a manifest", () => {
  const entries = toRunPropsEntries(
    toConfig({
      root: ".",
      sections: {
        a: { relativeInputPaths: ["x.ts"], relativeOutdir: "o" },
        b: { relativeInputPaths: ["x.ts"], relativeOutdir: "o" },
      },
    }),
  )
  assert.notEqual(entries[0].manifestPath, entries[1].manifestPath)
})

test("toRunPropsEntries defaults an absent outputModuleNamespace to []", () => {
  const entries = toRunPropsEntries(
    toConfig({
      root: ".",
      sections: { s: { relativeInputPaths: ["x.ts"], relativeOutdir: "o" } },
    }),
  )
  assert.deepEqual(entries[0].outputModuleNamespace, [])
})

test("toRunPropsEntries threads elmCodegenOverrides into elmCodegenConfig", () => {
  const entries = toRunPropsEntries(
    toConfig({
      root: ".",
      sections: {
        s: { relativeInputPaths: ["x.ts"], relativeOutdir: "o", elmCodegenOverrides: { debug: true } },
      },
    }),
  )
  assert.equal(entries[0].elmCodegenConfig.debug, true)
})

test("manifest only admits .elm paths, so a mangled one can't aim the delete elsewhere", () => {
  assert.equal(manifest.safeParse({ files: ["/out/Locale.elm"] }).success, true)
  assert.equal(manifest.safeParse({ files: ["/out/elm.json"] }).success, false)
})

test("toSerializable drops true cycles but keeps shared (DAG) references and all fields", () => {
  const shared: Record<string, unknown> = { v: 1 }
  const root: Record<string, unknown> = { type: "object", a: shared, b: shared }
  root.self = root // direct cycle
  shared.parent = root // cycle through a shared node

  // would throw under plain JSON.stringify; must not here
  const out = toSerializable(root) as Record<string, any>

  assert.equal(out.type, "object") // structural field preserved
  assert.equal(out.self, undefined) // back-edge dropped
  // the shared node survives in BOTH positions (DAG kept, not collapsed/dropped)
  assert.deepEqual(out.a, { v: 1 })
  assert.deepEqual(out.b, { v: 1 })
  assert.equal(out.a.parent, undefined) // only its cyclic back-edge is gone
})

test("toSerializable stamps `partial` onto enum-keyed partialRecord defs (zod keeps partiality in internal state stringify never emits)", () => {
  const out = toSerializable({
    part: z.partialRecord(z.enum(["a", "b"]), z.string()),
    full: z.record(z.enum(["a", "b"]), z.string()),
    stringKeyed: z.partialRecord(z.string(), z.string()),
  }) as Record<string, any>

  assert.equal(out.part.def.partial, true)
  assert.equal("partial" in out.full.def, false)
  // string-keyed records generate as Dict — missing keys are already the natural case
  assert.equal("partial" in out.stringKeyed.def, false)
})

test("the corpus config plans absolute, package-rooted paths so `pnpm generate` is cwd-independent", () => {
  for (const e of toRunPropsEntries(corpus)) {
    assert.ok(path.isAbsolute(e.inputPath), `input absolute: ${e.inputPath}`)
    assert.ok(e.inputPath.startsWith(packageRoot), `input under packageRoot: ${e.inputPath}`)
    assert.ok(
      path.isAbsolute(e.elmCodegenConfig.outdir),
      `outdir absolute: ${e.elmCodegenConfig.outdir}`,
    )
    assert.ok(
      e.elmCodegenConfig.outdir.startsWith(packageRoot),
      `outdir under packageRoot: ${e.elmCodegenConfig.outdir}`,
    )
  }
})

// must agree with Builder.elm's `String.Extra.camelize >> toTitleCase`, or a generated module reads as missing
for (const [input, expected] of [
  ["storePageProjection", "StorePageProjection"],
  ["StorePageProjection", "StorePageProjection"],
  ["store_page_projection", "StorePageProjection"],
  ["store-page", "StorePage"],
  ["trailing_", "Trailing"],
  ["v2Thing", "V2Thing"],
] as const) {
  test(`toElmModuleSegment(${JSON.stringify(input)}) === ${JSON.stringify(expected)}`, () => {
    assert.equal(toElmModuleSegment(input), expected)
  })
}

// a schema's version is the wire contract: it moves when the shape moves, and only then
const versionOf = (schema: z.ZodType) => schemaVersionOf(toSerializable({ schema }))

test("schemaVersionOf is the same for the same shape with fields in any order, at any depth", () => {
  const a = z.object({ id: z.string(), inner: z.object({ x: z.number(), y: z.boolean() }) })
  const b = z.object({ inner: z.object({ y: z.boolean(), x: z.number() }), id: z.string() })
  assert.equal(versionOf(a), versionOf(b))
})

test.describe("schemaVersionOf moves when the shape on the wire moves", () => {
  const base = z.object({ id: z.string(), inner: z.object({ x: z.number() }) })
  for (const [why, changed] of [
    ["a field's type changed", z.object({ id: z.number(), inner: z.object({ x: z.number() }) })],
    ["a nested field became optional", z.object({ id: z.string(), inner: z.object({ x: z.number().optional() }) })],
    ["a field was added", z.object({ id: z.string(), inner: z.object({ x: z.number() }), more: z.string() })],
    ["a field was renamed", z.object({ key: z.string(), inner: z.object({ x: z.number() }) })],
  ] as const) {
    test(why, () => assert.notEqual(versionOf(changed), versionOf(base)))
  }
})

test.describe("schemaVersionOf ignores what a consumer assigned onto a schema", () => {
  const page = () => z.object({ id: z.string(), hours: z.array(z.object({ day: z.number() })) })
  const bare = page()

  test("on the schema itself, including a decoration that points back at it", () => {
    const schema = page()
    const decorated = Object.assign(schema, {
      topic: { name: "page", schema: z.tuple([z.literal("Published"), schema]) },
      Id: z.string(),
      LABEL: "page",
    })
    assert.equal(versionOf(decorated), versionOf(bare))
  })

  test("on a schema nested inside it", () => {
    const day = Object.assign(z.object({ day: z.number() }), { Day: z.number(), _: { from: () => 1 } })
    const decorated = z.object({ id: z.string(), hours: z.array(day) })
    assert.equal(versionOf(decorated), versionOf(bare))
  })

  test("and still moves when the decorated schema's own shape moves", () => {
    const changed = Object.assign(z.object({ id: z.number(), hours: z.array(z.object({ day: z.number() })) }), {
      LABEL: "page",
    })
    assert.notEqual(versionOf(changed), versionOf(bare))
  })
})

test("toSerializable leaves a schema's decorations out, and keeps everything zod put on it", () => {
  const bare = toSerializable({ s: z.object({ n: z.number().int(), e: z.enum(["a", "b"]) }) })
  const decorated = toSerializable({
    s: Object.assign(z.object({ n: z.number().int(), e: z.enum(["a", "b"]) }), { topic: { name: "t" } }),
  })
  assert.deepEqual(decorated, bare)
  assert.equal((bare as any).s.def.shape.n.isInt, true)
  assert.deepEqual((bare as any).s.def.shape.e.options, ["a", "b"])
})

test("schemaVersionOf ignores a default's value: the decoder never reads it", async () => {
  // zod evaluates a default function each time the schema is serialized
  const stamped = z.object({ at: z.iso.datetime().default(() => new Date().toISOString()) })
  const first = versionOf(stamped)
  await new Promise((resolve) => setTimeout(resolve, 5))
  assert.equal(versionOf(stamped), first)
  assert.equal(versionOf(z.object({ n: z.number().default(1) })), versionOf(z.object({ n: z.number().default(2) })))
  assert.notEqual(versionOf(z.object({ n: z.number().default(1) })), versionOf(z.object({ n: z.string().default("1") })))
})

test("schemaVersionOf is 8 base64url chars", () => {
  assert.match(versionOf(z.object({ id: z.string() })), /^[A-Za-z0-9_-]{8}$/)
})

test("toElmModuleName names a module the way Builder.elm does", () => {
  assert.equal(toElmModuleName([], "storePageProjection"), "StorePageProjection")
  assert.equal(toElmModuleName(["api", "generated"], "user_account"), "Api.Generated.UserAccount")
})

test("toSchemaVersionsModule is byte-stable: keys sorted, whatever order they came in", () => {
  const a = toSchemaVersionsModule(["src/a.ts"], { "B.Thing": "bbbbbbbb", A: "aaaaaaaa" })
  const b = toSchemaVersionsModule(["src/a.ts"], { A: "aaaaaaaa", "B.Thing": "bbbbbbbb" })
  assert.equal(a, b)
  assert.equal(
    a,
    [
      "// generated by typewriter from src/a.ts: do not edit.",
      "// each generated Elm module's `schemaVersion`, by module name.",
      "export const schemaVersions = {",
      '  "A": "aaaaaaaa",',
      '  "B.Thing": "bbbbbbbb",',
      "} as const;",
      "",
    ].join("\n"),
  )
})
