import * as path from "path"
import { fileURLToPath } from "url"
import * as ElmCodegen from "../lib/elmCodegen.js"

// typewriter's own Elm generator project (codegen/) lives beside this package,
// independent of the caller's `root`. derive it from this module's location so
// external configs — which root their *inputs* elsewhere (e.g. another repo's
// schemas) — still find the generator. `src/config.ts` → `..` is the package root.
export const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

/** reference another config's generated modules instead of regenerating them: each named export
 * of `from` (its module name, e.g. `Locale`) whose structure matches a nested type in this section
 * is referenced as `Locale.Value` — imported, not hoisted. what can match: enums/literal unions,
 * discriminated unions, tagged-tuple unions, and objects (an import whose root is an object is
 * referenced wherever a structurally identical object appears). */
export type ConfigImport = {
  from: Config
  names: string[]
}

/** one section: generate every zod export of each input file into `relativeOutdir`, under
 * `outputModuleNamespace` */
export type ConfigSection = {
  relativeInputPaths: string[]
  relativeOutdir: string
  outputModuleNamespace?: string[]
  imports?: ConfigImport[]
  /** where to write this section's schema versions as a TS module (`export const schemaVersions`),
   * relative to the launch dir like `relativeOutdir`. each generated module also exposes its own
   * `schemaVersion : String`. */
  relativeSchemaVersionsPaths?: string[]
  elmCodegenOverrides?: Partial<Pick<ElmCodegen.Config, "generatorModulePath" | "debug">>
}

/** what a caller writes; `toConfig` fills in the rest */
export type ConfigParams = {
  root?: string
  sections: Record<string, ConfigSection>
}

export type Config = Required<ConfigParams> & {
  workdirPath: string
  elmCodegenConfig: ElmCodegen.Config
}

export const toConfig = ({ root = ".", sections }: ConfigParams): Config => ({
  root,
  workdirPath: path.join(root, ".typewriter"),
  sections,
  elmCodegenConfig: {
    // `debug: false` compiles the generator with --optimize, which rejects any `Debug.*` in it
    debug: false,
    cwd: path.join(packageRoot, "codegen"),
    generatorModulePath: "GenerateZodBindings.elm",
    outdir: "generated",
  },
})
