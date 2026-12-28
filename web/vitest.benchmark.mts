// Used only by `npm run benchmark`. It sends invented CVs to the real Gemini, so normal tests never include it.
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// One model for all cases, so the results can be compared. The free tier allows only 20 requests for gemini-helium.
const MODEL = "gemini-3.5-flash-lite";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["tests/benchmark/run.ts"], testTimeout: 60 * 60_000, disableConsoleIntercept: true, env: { GEMINI_MODEL: MODEL } },
});
