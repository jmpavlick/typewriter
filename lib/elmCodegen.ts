import z from "zod"
import os from "os"
import path from "path"
import * as fs from "fs"
import { execFile } from "child_process"
import { promisify } from "util"

// drives an elm-codegen generator (a `Gen.CodeGen.Generate` program) ourselves instead of through
// elm-codegen's `run`, which writes files wherever it's pointed, logs instead of failing, and calls
// `process.exit` on a flags-decode failure, a generator error, or a type-inference warning. here
// every outcome is a resolved list of files or a rejected promise, and nothing touches the disk.

export const config = z.object({
  cwd: z.string(),
  generatorModulePath: z.string(),
  outdir: z.string(),
  debug: z.boolean(),
})
export type Config = z.infer<typeof config>

/** one file the generator produced (Gen.CodeGen.Generate's `File`) */
export type File = {
  path: string
  contents: string
  warnings: { declaration: string; warning: string }[]
}

type Port<T> = { subscribe: (f: (value: T) => void) => void }
type Generator = {
  init: (options: { flags: unknown }) => {
    ports: {
      onSuccessSend?: Port<File[]>
      onFailureSend?: Port<{ title: string; description: string }[]>
      onInfoSend?: Port<string>
    }
  }
}

/** `elm make` the generator to JS and load it. `debug: false` adds --optimize, which rejects any
 * `Debug.*` in the generator. */
const compile = async ({ cwd, generatorModulePath, debug }: Config): Promise<Generator> => {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "typewriter-"))
  const output = path.join(dir, "generator.js")
  try {
    await promisify(execFile)(
      "elm",
      ["make", generatorModulePath, `--output=${output}`, ...(debug ? [] : ["--optimize"])],
      { cwd, maxBuffer: 64 * 1024 * 1024 }
    )
  } catch (e) {
    const err = e as NodeJS.ErrnoException & { stderr?: string }
    await fs.promises.rm(dir, { recursive: true, force: true })
    throw new Error(
      err.code === "ENOENT"
        ? "typewriter: `elm` not found on $PATH (run through a package script so node_modules/.bin is on it)"
        : `typewriter: the generator failed to compile\n\n${err.stderr || err.message}`
    )
  }

  // the compiled JS is an IIFE that installs `Elm` on whatever `this` it's called with
  const scope: { Elm?: Record<string, Generator> } = {}
  new Function(await fs.promises.readFile(output, "utf8")).call(scope)
  await fs.promises.rm(dir, { recursive: true, force: true })

  const moduleName = path.parse(generatorModulePath).name
  const generator = scope.Elm?.[moduleName]
  if (generator === undefined) {
    throw new Error(`typewriter: compiled generator has no module ${moduleName}`)
  }
  return generator
}

// one compile per generator per process: every section of every config shares it
const compiled = new Map<string, Promise<Generator>>()

const compileOnce = (cfg: Config): Promise<Generator> => {
  const key = JSON.stringify([path.resolve(cfg.cwd), cfg.generatorModulePath, cfg.debug])
  const existing = compiled.get(key)
  if (existing !== undefined) return existing
  const pending = compile(cfg)
  compiled.set(key, pending)
  return pending
}

/** run the generator on `flags`, resolving with the files it produced */
export const generate =
  (cfg: Config) =>
  async (flags: unknown): Promise<File[]> => {
    const generator = await compileOnce(cfg)
    return new Promise((resolve, reject) => {
      // a runtime exception in `init` (a crash, a `Debug.todo`) throws here, rejecting the promise
      const { ports } = generator.init({ flags })
      ports.onSuccessSend?.subscribe(resolve)
      ports.onFailureSend?.subscribe((errors) =>
        reject(
          new Error(
            `typewriter: the generator failed\n\n` +
              errors.map(({ title, description }) => `${title}\n\n${description}`).join("\n\n")
          )
        )
      )
      ports.onInfoSend?.subscribe((info) => console.log(info))
    })
  }
