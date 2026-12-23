// The benchmark with REAL Gemini and invented CVs. It never touches the database.
//   npm run benchmark                       the 12 tuning cases
//   npm run benchmark -- --mode heldout     the 8 held-out cases, once, for the final report
// It starts only after the owner approved the labels (see approved.json).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { AI_MESSAGES } from "@/lib/ai/errors";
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
const codeHash = hash(["src/lib/prompts.ts", "src/lib/match-score.ts", "src/lib/schemas.ts", "src/lib/ai/cv.ts", "src/lib/ai/client.ts"]);

const RATE_LIMIT_WAIT_MS = 65_000;

let models: string[] = [];
let refused: string[] = []; // why Gemini said no, so a failed run can be explained
const realFetch = globalThis.fetch;
vi.stubGlobal("fetch", async (...args: Parameters<typeof fetch>) => {
  const response = await realFetch(...args);
  const url = args[0] instanceof Request ? args[0].url : String(args[0]);
  const model = /models\/([^:]+)/.exec(url)?.[1] ?? "unknown";
  if (response.ok) models.push(model);
  else {
    const body = await response.clone().json().catch(() => null);
    const limit = /GenerateRequestsPer\w+/.exec(JSON.stringify(body))?.[0] ?? ""; // per minute or per day
    refused.push(`${model} ${response.status} ${limit}: ${String(body?.error?.message ?? "no reason given").slice(0, 400)}`);
  }
  return response;
});

async function runCase(c: Case, run: number): Promise<Run> {
  models = [];
  refused = [];
  const start = Date.now();
  const base = () => ({ id: c.id, run, models, refused, seconds: Math.round((Date.now() - start) / 1000) });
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
  const used = heldout && existsSync(output) && JSON.parse(readFileSync(output, "utf8")).metrics.cases > 0;
  expect(used, "The held-out cases may run only once.").toBe(false);

  process.loadEnvFile(".env.local");
  const runs: Run[] = [];
  for (const c of cases) {
    for (let run = 1; run <= (REPEAT_IDS.includes(c.id) ? 3 : 1); run++) {
      let last = await runCase(c, run);
      if (last.error === AI_MESSAGES.rate_limited) {
        console.log("Too many requests. Waiting about a minute, then one more try.");
        await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_WAIT_MS));
        last = await runCase(c, run);
      }
      runs.push(last);
      console.log(`Case ${c.id} run ${run}: ${last.error ?? last.score?.score ?? "no score"}`, last.error ? last.refused : "");
      mkdirSync(`${DIR}/results`, { recursive: true });
      const weights = Object.fromEntries(runs.filter((r) => r.run === 1 && r.score).map((r) => [r.id, scoresWithWeights(r.score!)]));
      const metrics = measure(cases, runs);
      const report = { date: new Date().toISOString(), labelsHash, codeHash, metrics, ratings: ratingAgreement(metrics.scores), weights, runs };
      writeFileSync(output, JSON.stringify(report, null, 2)); // saved after every case, so nothing is lost
      const broken = runs.length === 3 && runs.every((r) => r.error);
      expect(broken, "The first 3 runs all failed, so the benchmark stopped early.").toBe(false);
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  }
});
