import * as ElmCodegen from "../lib/elmCodegen.js"
import z from "zod"
import path from "path"
import { createHash } from "crypto"
import stringify from "safe-stable-stringify"
import { execFile } from "child_process"
import { promisify } from "util"
import * as Astify from "./astify.js"
import * as fs from "../lib/fs.js"
import { type Config, type ConfigImport } from "./config.js"

/** a live zod schema: told by its duck type, since the caller's zod may not be this package's copy */
const isSchema = (
  value: object,
): value is Record<string, unknown> & { clone: () => object; def: unknown } =>
  typeof (value as { clone?: unknown }).clone === "function" &&
  typeof (value as { def?: unknown }).def === "object" &&
  "_zod" in value

/** a schema with only the properties zod gives it: a fresh clone has exactly those, so anything
 * the original has on top was assigned by a consumer (`Object.assign(schema, { topic, ... })`) */
const withoutDecorations = (value: object): object => {
  if (!isSchema(value)) return value
  const own = Object.keys(value.clone())
  const keys = Object.keys(value)
  if (keys.length === own.length) return value
  return Object.fromEntries(own.filter((k) => k in value).map((k) => [k, value[k]]))
}

/**
 * Astify hands back live Zod schema instances. Consumers may decorate those instances
 * with non-structural metadata (e.g. a back-reference to a parent object) that forms a
 * cycle — which makes both our debug dump and elm-codegen's flag serialization throw.
 * Flatten to a plain, acyclic value: drop a node only when it reappears on its OWN path
 * (a genuine cycle), never when it's merely shared (a DAG), so every structural field the
 * Elm decoder reads is preserved.
 *
 * A schema's decorations are left out altogether: what comes back for a schema is what zod put on
 * it and nothing a consumer assigned. So neither the generated module nor its `schemaVersion` can
 * depend on them: attaching a `.topic` to a schema is not a change to its shape on the wire.
 */
export const toSerializable = (decls: unknown): unknown => {
  // `emitted` is what stringify walks into (and so the `this` of the node's children); `raw` is
  // the node as it was handed in, which is what a back-edge points at
  const ancestors: { raw: object; emitted: object }[] = []
  return JSON.parse(
    JSON.stringify(decls, function (this: unknown, _key: string, value: unknown) {
      if (value !== null && typeof value === "object") {
        // unwind ancestors that aren't the current holder, then detect a back-edge
        while (ancestors.length > 0 && ancestors[ancestors.length - 1].emitted !== this) {
          ancestors.pop()
        }
        if (ancestors.some((a) => a.raw === value)) return undefined
        const emitted = withoutDecorations(value)
        ancestors.push({ raw: value, emitted })

        // `z.partialRecord` serializes identically to `z.record` — zod keeps partiality only in
        // the keyType's internal `_zod.values` (a Set on the exhaustive record, undefined on the
        // partial one), which stringify never emits. Stamp it onto the def IN PLACE (a copy would
        // break the ancestor identities the cycle guard relies on) so the Elm decoder can see it.
        const def = value as Record<string, unknown>
        if (
          def.type === "record" &&
          def.keyType instanceof z.ZodType &&
          def.keyType.def.type === "enum" &&
          def.keyType._zod.values === undefined
        ) {
          def.partial = true
        }
        return emitted
      }
      return value
    }),
  )
}

/** a module path segment as Builder.elm names it (`String.Extra.camelize >> toTitleCase`), so the
 * TS side can know every generated module's path ahead of the run */
export const toElmModuleSegment = (s: string): string =>
  s
    .trim()
    .replace(/[-_\s]+(.)?/g, (_, c?: string) => (c ?? "").toUpperCase())
    .replace(/^[a-z]/, (c) => c.toUpperCase())

/** a schema's version: a short hash of its serialized zod (the output of `toSerializable`), so it
 * moves when the shape on the wire moves and only then. `safe-stable-stringify` sorts object keys
 * at every depth, so reordering an object's fields doesn't change it. a `.default()`'s value is left
 * out: the decoder unwraps a default to its inner type and never reads it, and zod evaluates a
 * default function on every serialization (`.default(() => new Date().toISOString())` would make
 * every run a new version). base64url, 8 chars: 48 bits, safe in a redis key, a URL or a string
 * literal. */
export const schemaVersionOf = (serializableDecl: unknown): string =>
  createHash("sha256")
    .update(stringify(
      serializableDecl,
      function (this: { type?: unknown }, key, value) { 
        return key === "defaultValue" && this?.type === "default" ? undefined : value 
      })!)
    .digest("base64url")
    .slice(0, 8)

/** a generated module's name, as Builder.elm names it (`Api.Generated.User`) */
export const toElmModuleName = (outputModuleNamespace: string[], declName: string): string =>
  [...outputModuleNamespace, declName].map(toElmModuleSegment).join(".")

/** the generator's report (codegen/GenerateZodBindings.elm), handed back beside the modules: every
 * decl that couldn't be fully generated, with why. always present, even when empty. */
const REPORT_PATH = "errors.json"
const report = z.array(z.object({ name: z.string(), messages: z.array(z.string()) }))

/** a `Config` describes all of the program's executions; `RunProps` describes a single execution of the program

  a `Config` becomes many `RunProps`es
 */
export const runProps = z.object({
  label: z.string(),
  inputPath: z.string(),
  outputModuleNamespace: z.array(z.string()),
  elmCodegenConfig: ElmCodegen.config,
  zodAstOutputPath: z.string(),
  manifestPath: z.string(),
  imports: z.array(z.custom<ConfigImport>()),
  schemaVersionsPaths: z.array(z.string()),
})
export type RunProps = z.infer<typeof runProps>

/** what the generator gets per import: the module the export was generated into, and its zod */
type ResolvedImport = { moduleName: string[]; value: unknown }

/** find each imported name among the exports of the imported config's inputs. a name must match
 * exactly one export across that config's sections. */
const resolveImports = async (imports: ConfigImport[]): Promise<ResolvedImport[]> =>
  (
    await Promise.all(
      imports.map(async ({ from, names }) => {
        const exported = (
          await Promise.all(
            toRunPropsEntries(from).map(async ({ inputPath, outputModuleNamespace }) =>
              Object.entries(await Astify.execute(inputPath)).map(([name, schema]) => ({
                name,
                moduleName: [...outputModuleNamespace, name].map(toElmModuleSegment),
                schema,
              }))
            )
          )
        ).flat()

        return names.map((name) => {
          const matches = exported.filter((e) => e.name === name)
          if (matches.length !== 1) {
            throw new Error(
              `typewriter: import "${name}" matched ${matches.length} exports of the imported config (need exactly 1)`
            )
          }
          return { moduleName: matches[0].moduleName, value: toSerializable(matches[0].schema) }
        })
      })
    )
  ).flat()

/** the files one run (section × input path) wrote, as absolute paths. outdirs are shared — other
 * sections, other configs, and hand-written modules can live beside ours — so the next run deletes
 * exactly these, never the whole directory. `.elm` only, so a mangled manifest can't aim the delete
 * anywhere else. */
export const manifest = z.object({
  files: z.array(z.string().endsWith(".elm")),
})
export type Manifest = z.infer<typeof manifest>

/** the previous run's manifest, or none on a first run (or a fresh clone — `.typewriter/` is
 * gitignored, so a schema deleted before then leaves its module behind) */
const readManifest = async (manifestPath: string): Promise<Manifest> => {
  if (!(await fs.exists(manifestPath))) return { files: [] }
  return manifest.parse(JSON.parse(await fs.readFile(manifestPath)))
}

/** each generated module's schema version, by module name (`toElmModuleName`) */
export type SchemaVersions = Record<string, string>

export const run = async (
  {
    label,
    inputPath,
    elmCodegenConfig,
    zodAstOutputPath,
    manifestPath,
    outputModuleNamespace,
    imports,
  }: RunProps,
  // handed this run's versions as soon as they're known: they derive from the input alone, so they
  // hold even when generating some module later fails
  onSchemaVersions: (versions: SchemaVersions) => void = () => {},
): Promise<void> => {
  const decls = await Astify.execute(inputPath)
  const resolvedImports = await resolveImports(imports)
  // flatten the live Zod instances to a plain, acyclic value: the generator's flags must
  // serialize, and consumer-attached cyclic decorations (e.g. shepherd's `.topic`) would otherwise
  // make that throw. the Elm decoder reads only the structural fields, all of which survive this.
  const serializableDecls = toSerializable(decls)

  await fs.writeFileUtf8(zodAstOutputPath, JSON.stringify(serializableDecls, null, 2), {
    overwrite: true,
    mkdirP: true,
  })

  // one version per decl, and so per generated module: each module exposes its own `schemaVersion`
  const versioned = Object.fromEntries(
    Object.entries(serializableDecls as Record<string, unknown>).map(([name, schema]) => [
      name,
      { schemaVersion: schemaVersionOf(schema), schema },
    ]),
  )

  const files = await ElmCodegen.generate(elmCodegenConfig)({
    outputModuleNamespace,
    decls: versioned,
    imports: resolvedImports,
  })


  onSchemaVersions(
    Object.fromEntries(
      Object.entries(versioned).map(([name, { schemaVersion }]) => [
        toElmModuleName(outputModuleNamespace, name),
        schemaVersion,
      ]),
    ),
  )

  const errors = report.parse(JSON.parse(files.find((f) => f.path === REPORT_PATH)?.contents ?? "[]"))
  const modules = files.filter((f) => f.path !== REPORT_PATH)

  // swap last run's modules for this run's: delete what the previous manifest owned (so deleted
  // schemas don't leave stale modules), then write the new ones. modules generate even when some
  // decls error, so the outdir always holds the best this run could do.
  const written = modules.map((f) => path.resolve(elmCodegenConfig.outdir, f.path))
  const previous = await readManifest(manifestPath)
  await Promise.all(
    previous.files.filter((p) => !written.includes(p)).map((p) => fs.rm(p, { force: true }))
  )
  await fs.writeFileUtf8(manifestPath, JSON.stringify({ files: written } satisfies Manifest, null, 2), {
    overwrite: true,
    mkdirP: true,
  })
  await Promise.all(
    modules.map((f, i) => fs.writeFileUtf8(written[i], f.contents, { overwrite: true, mkdirP: true }))
  )

  const source = path.relative(process.cwd(), inputPath)
  console.log(`typewriter: ${source} → ${modules.length} module(s) in ${elmCodegenConfig.outdir}`)

  // elm-codegen's own type inference flags a declaration it couldn't type; the module is written,
  // but it may not compile
  const warnings = modules.flatMap((f) =>
    f.warnings.map(({ declaration, warning }) => ({ name: `${f.path} (${declaration})`, messages: [warning] }))
  )
  const failures = [...errors, ...warnings]
  if (failures.length > 0) {
    throw new Error(
      `typewriter: section "${label}": ${failures.length} schema(s) in ${source} could not be generated\n` +
        failures
          .map(({ name, messages }) => [`\n  ${name}`, ...messages.map((m) => `    - ${m}`)].join("\n"))
          .join("")
    )
  }
}

/** flatten a `Config` into one `RunProps` per (section × input path). pure — no IO.
 * `root` is resolved to an absolute path here so inputs resolve the same regardless
 * of the caller's cwd; outputs (per-section `relativeOutdir`) stay relative to the
 * launch dir, which is how callers land generated code wherever they want. */
export const toRunPropsEntries = ({
  root,
  elmCodegenConfig: globalElmCodegenConfig,
  sections,
  workdirPath,
}: Config): RunProps[] => {
  const absoluteRoot = path.resolve(root)

  const fromSection = ([
    label,
    {
      relativeInputPaths,
      relativeOutdir,
      elmCodegenOverrides,
      outputModuleNamespace,
      imports,
      relativeSchemaVersionsPaths,
    },
  ]: [string, Config["sections"][number]]): RunProps[] => {
    const elmCodegenConfig: ElmCodegen.Config = {
      ...globalElmCodegenConfig,
      outdir: relativeOutdir,
      ...{ ...elmCodegenOverrides },
    }

    return relativeInputPaths.map((rip) => {
      const inputPath = path.join(absoluteRoot, rip)
      // keyed by section too: two sections reading the same input must not share a manifest
      const runWorkdir = path.join(workdirPath, label, rip.replace(/\.[^.]+$/, ""))

      return {
        label,
        inputPath,
        outputModuleNamespace: outputModuleNamespace ?? [],
        elmCodegenConfig,
        zodAstOutputPath: `${runWorkdir}.json`,
        manifestPath: `${runWorkdir}.manifest.json`,
        imports: imports ?? [],
        schemaVersionsPaths: relativeSchemaVersionsPaths ?? [],
      }
    })
  }

  return Array.from(Object.entries(sections)).flatMap(fromSection)
}

/** best-effort `elm-format --yes` over the generated output dirs: any failure (including a
 * missing `elm-format`) only warns — the output is valid Elm either way. */
const elmFormat = async (entries: RunProps[]): Promise<void> => {
  const outdirs = [...new Set(entries.map((e) => e.elmCodegenConfig.outdir))]
  if (outdirs.length === 0) return
  try {
    await promisify(execFile)("elm-format", ["--yes", ...outdirs])
  } catch (e) {
    console.warn(
      (e as NodeJS.ErrnoException).code === "ENOENT"
        ? "typewriter: elm-format not found in $PATH; skipping formatting"
        : `typewriter: elm-format failed; output left unformatted\n${e}`
    )
  }
}

/** a section's schema versions as a TS module, so TS code that shares the wire with the generated
 * Elm (a writer keying redis by version, say) imports the same constants. keys sorted: byte-stable. */
export const toSchemaVersionsModule = (sources: string[], versions: SchemaVersions): string =>
  [
    `// generated by typewriter from ${sources.join(", ")}: do not edit.`,
    "// each generated Elm module's `schemaVersion`, by module name.",
    "export const schemaVersions = {",
    ...Object.keys(versions)
      .sort()
      .map((name) => `  ${JSON.stringify(name)}: ${JSON.stringify(versions[name])},`),
    "} as const;",
    "",
  ].join("\n")

/** write each section's versions to its `relativeSchemaVersionsPaths`, all of its runs' modules in one
 * file */
const writeSchemaVersions = async (
  entries: RunProps[],
  versionsByRun: Map<RunProps, SchemaVersions>,
): Promise<void> => {
  const labels = [...new Set(entries.map((e) => e.label))]
  await Promise.all(
    labels.flatMap((label) => {
      const runs = entries.filter((e) => e.label === label)
      const paths = runs[0].schemaVersionsPaths
      if (paths.length === 0) return []
      const versions = Object.assign({}, ...runs.map((r) => versionsByRun.get(r) ?? {}))
      const sources = runs.map((r) => path.relative(process.cwd(), r.inputPath))
      const contents = toSchemaVersionsModule(sources, versions)
      return paths.map((p) => fs.writeFileUtf8(p, contents, { overwrite: true, mkdirP: true }))
    }),
  )
}

/** the full pipeline: each config runs in order, its sections concurrently, and every run goes to
 * completion whatever the others do — so one bad schema doesn't hide the rest, and every module
 * that can be generated is. throws an `AggregateError` naming every failure at the end; the CLI
 * turns that into a non-zero exit. */
export const runAll = async (...configs: Config[]): Promise<void> => {
  const failures: unknown[] = []
  for (const config of configs) {
    const entries = toRunPropsEntries(config)
    const versionsByRun = new Map<RunProps, SchemaVersions>()
    const outcomes = await Promise.allSettled(
      entries.map((e) => run(e, (versions) => versionsByRun.set(e, versions))),
    )
    await writeSchemaVersions(entries, versionsByRun)
    failures.push(...outcomes.flatMap((o) => (o.status === "rejected" ? [o.reason] : [])))
    await elmFormat(entries)
  }
  if (failures.length > 0) {
    // a generator that fails to compile rejects every run that shares it: say so once
    const messages = [...new Set(failures.map((f) => (f instanceof Error ? f.message : String(f))))]
    throw new AggregateError(
      failures,
      `typewriter: ${failures.length} run(s) failed\n\n` + messages.join("\n\n")
    )
  }
}
