// Used only by `npm run benchmark`. It sends invented CVs to the real Gemini, so normal tests never include it.
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["tests/benchmark/run.ts"], testTimeout: 60 * 60_000, disableConsoleIntercept: true },
});
