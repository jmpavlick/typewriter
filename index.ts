#!/usr/bin/env node
import { runAll } from "./src/main.js"
import corpus, { imported } from "./tests/corpus.config.js"

// `pnpm generate`: regenerate the example corpus. real callers import { toConfig } and { runAll }
// and pass their own config.
try {
  await runAll(imported, corpus)
} catch (err) {
  // runAll's AggregateError message already names every failure
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
}
