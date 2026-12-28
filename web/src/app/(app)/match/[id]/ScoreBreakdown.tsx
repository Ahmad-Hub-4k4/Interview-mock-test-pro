// Shows how the score was calculated: points, CV quotes and deductions.
import { Card } from "@/components/ui";
import { STATUS_VALUE, type CheckedRequirement, type ScorePart, type Status } from "@/lib/match-score";
import type { MatchResult } from "@/lib/schemas";

const STATUS: Record<Status, { label: string; color: string }> = {
  met: { label: "Met", color: "bg-green-100 text-green-800" },
  partly: { label: "Partly met", color: "bg-amber-100 text-amber-800" },
  not_found: { label: "Not found", color: "bg-red-100 text-red-800" },
};
const points = (n: number) => String(Math.round(n * 10) / 10);

export function ScoreBreakdown({ details }: { details: NonNullable<MatchResult["details"]> }) {
  const { score, raw, applicable, parts, excluded, requirements } = details;
  return (
    <Card className="space-y-6 lg:col-span-3">
      <div>
        <h2 className="mb-2 font-semibold">How your score was calculated</h2>
        <p>
          You earned <strong>{points(raw)} of {applicable} points</strong> that count for this job.
          {excluded.length > 0 ? (
            <>
              {" "}
              {points(raw)} ÷ {applicable} × 100 = <strong>{score}/100</strong>.
            </>
          ) : (
            <>
              {" "}
              Every category counts for this job, so your final score is <strong>{score}/100</strong>.
            </>
          )}
        </p>
        {excluded.length > 0 && (
          <div className="mt-3 rounded-lg bg-brand-soft p-3 text-sm">
            <p className="font-medium">Categories that do not count for this job</p>
            <ul className="my-1 list-disc pl-5">
              {excluded.map((e) => (
                <li key={e.label}>
                  {e.label} ({e.weight} points): {e.reason}
                </li>
              ))}
            </ul>
            <p>
              You do not lose these points. The other categories add up to {applicable} points, so we scale your result
              from {applicable} to 100.
            </p>
          </div>
        )}
      </div>

      {parts.map((part) => (
        <Part key={part.key} part={part} requirements={requirements} />
      ))}

      <p className="text-xs text-muted">
        AI suggests quotes from your CV. Our code checks that each quote is really in your CV and calculates the points.
        A quote proves that your CV says it, not how good you are at it. The weights are our starting values and are not
        scientifically proven.
        {details.from_scan && " This CV was read from a scan, so quotes are checked against the text that AI read, not the picture."}
      </p>
    </Card>
  );
}

function Part({ part, requirements }: { part: ScorePart; requirements: CheckedRequirement[] }) {
  const lost = part.weight - part.points;
  const skills = part.key === "required" || part.key === "preferred" ? requirements.filter((r) => r.kind === part.key) : [];
  const projects = part.key === "projects" ? requirements.filter((r) => r.kind === "required" && r.project) : [];
  const each = part.weight / (skills.length || 1);

  return (
    <div>
      <div className="flex justify-between gap-3 font-medium">
        <h3>{part.label}</h3>
        <span className="whitespace-nowrap">
          {points(part.points)} of {part.weight}
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-page">
        <div className="h-2 rounded-full bg-accent" style={{ width: `${part.value * 100}%` }} />
      </div>
      <p className="mt-1 text-sm text-muted">
        {part.note} {lost >= 0.05 && `${points(lost)} points lost.`}
      </p>

      <ul className="mt-2 space-y-2 text-sm">
        {skills.map((r) => (
          <li key={r.name} className="rounded-lg border border-line p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{r.name}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[r.status].color}`}>{STATUS[r.status].label}</span>
              <span className="ml-auto text-muted">
                {points(each * STATUS_VALUE[r.status])} of {points(each)}
              </span>
            </div>
            {r.quote && <Quote text={r.quote} />}
            {r.status !== "met" && <p className="mt-1 text-muted">{r.note}</p>}
          </li>
        ))}
        {projects.map((r) => (
          <li key={r.name} className="rounded-lg border border-line p-3">
            <span className="font-medium">{r.name}</span>
            {r.project!.value < 1 && <span className="text-muted"> (related skill, counts half)</span>}
            <Quote text={r.project!.quote} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Quote({ text }: { text: string }) {
  return <blockquote className="mt-1 break-words border-l-2 border-accent pl-2 italic">&quot;{text}&quot;</blockquote>;
}
