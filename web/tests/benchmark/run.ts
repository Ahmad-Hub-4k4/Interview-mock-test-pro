// The benchmark with REAL Gemini and invented CVs. It never touches the database.
//   npm run benchmark                       the 12 tuning cases
//   npm run benchmark -- --mode heldout     the 8 held-out cases, once, for the final report
// It starts only after the owner approved the labels (see approved.json).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { compareWithJob, readCvDetails, readScan } from "@/lib/ai/cv";
import { checkCvText, readCvFile } from "@/lib/cv-text";
import { scoreMatch } from "@/lib/match-score";
import { asFile } from "../cv-files";
import { HELDOUT_CASES } from "./cases-heldout";
import { TUNE_CASES } from "./cases-tune";
import { measure, ratingAgreement, scoresWithWeights, type Run } from "./metrics";
import { TODAY, type Case } from "./types";

const DIR = "tests/benchmark";
const heldout = import.meta.env.MODE === "heldout";
const cases = heldout ? HELDOUT_CASES : TUNE_CASES;
const REPEAT_IDS = [1, 6, 12, 5, 13]; // these run 3 times, to see if the score changes
const PAUSE_MS = 5000; // stay below the free limit per minute

const hash = (files: string[]) => createHash("sha256").update(files.map((f) => readFileSync(f, "utf8").replaceAll("\r\n", "\n")).join()).digest("hex");
const labelsHash = hash([`${DIR}/cases-tune.ts`, `${DIR}/cases-heldout.ts`, `${DIR}/ratings.ts`]);
const codeHash = hash(["src/lib/prompts.ts", "src/lib/match-score.ts", "src/lib/schemas.ts", "src/lib/ai/cv.ts"]);

let models: string[] = [];
const realFetch = globalThis.fetch;
vi.stubGlobal("fetch", async (...args: Parameters<typeof fetch>) => {
  const response = await realFetch(...args);
  const url = args[0] instanceof Request ? args[0].url : String(args[0]);
  if (response.ok) models.push(/models\/([^:]+)/.exec(url)?.[1] ?? "unknown");
  return response;
});

async function runCase(c: Case, run: number): Promise<Run> {
  models = [];
  const start = Date.now();
  const base = () => ({ id: c.id, run, models, seconds: Math.round((Date.now() - start) / 1000) });
  try {
    let text = c.cv;
    if (c.scan) {
      const file = asFile(readFileSync(`tests/fixtures/${c.scan}`), c.scan);
      expect((await readCvFile(file)).text).toBeNull(); // the app must see that this is a scan
      text = checkCvText(await readScan(file));
    }
    const details = await readCvDetails(text); // used as it is, without corrections by a user
    const ai = await compareWithJob(text, details, c.job);
    return { ...base(), ai, score: scoreMatch(ai, text, c.job, details, TODAY) };
  } catch (error) {
    return { ...base(), error: (error as Error).message };
  }
}

it(`benchmark: ${heldout ? "held-out" : "tuning"} cases`, async () => {
  const approved = existsSync(`${DIR}/approved.json`) ? JSON.parse(readFileSync(`${DIR}/approved.json`, "utf8")) : null;
  expect(approved?.labelsHash, `The owner must approve these labels first. Hash: ${labelsHash}`).toBe(labelsHash);
  const output = `${DIR}/results/${heldout ? "heldout" : "tune"}.json`;
  if (heldout) expect(existsSync(output), "The held-out cases may run only once.").toBe(false);

  process.loadEnvFile(".env.local");
  const runs: Run[] = [];
  for (const c of cases) {
    for (let run = 1; run <= (REPEAT_IDS.includes(c.id) ? 3 : 1); run++) {
      runs.push(await runCase(c, run));
      const last = runs.at(-1)!;
      console.log(`Case ${c.id} run ${run}: ${last.error ?? last.score?.score ?? "no score"}`);
      mkdirSync(`${DIR}/results`, { recursive: true });
      const weights = Object.fromEntries(runs.filter((r) => r.run === 1 && r.score).map((r) => [r.id, scoresWithWeights(r.score!)]));
      const metrics = measure(cases, runs);
      const report = { date: new Date().toISOString(), labelsHash, codeHash, metrics, ratings: ratingAgreement(metrics.scores), weights, runs };
      writeFileSync(output, JSON.stringify(report, null, 2)); // saved after every case, so nothing is lost
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  }
});
