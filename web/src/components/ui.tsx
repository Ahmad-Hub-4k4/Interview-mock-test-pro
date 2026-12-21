// Small shared UI pieces. Server-safe (no hooks).
import Link from "next/link";
import { scoreLabel } from "@/lib/scoring";

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-line bg-white p-4 sm:p-6 ${className}`}>{children}</section>;
}

export function ScoreBadge({ score, size = "md" }: { score: number | null; size?: "md" | "lg" }) {
  if (score === null) return <span className="text-muted">-</span>;
  const color = score >= 70 ? "bg-green-100 text-green-800" : score >= 45 ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800";
  const sizing = size === "lg" ? "px-4 py-2 text-2xl" : "px-2 py-0.5 text-sm";
  return (
    <span className={`inline-block rounded-full font-semibold ${color} ${sizing}`} title={scoreLabel(score)}>
      {score}
      {size === "lg" && <span className="text-base font-medium">/100</span>}
    </span>
  );
}

export function SkillChips({ skills, tone }: { skills: string[]; tone: "good" | "bad" | "neutral" }) {
  if (skills.length === 0) return <p className="text-sm text-muted">None</p>;
  const color = { good: "bg-green-50 text-green-800", bad: "bg-red-50 text-red-800", neutral: "bg-brand-soft text-brand" }[tone];
  return (
    <ul className="flex flex-wrap gap-2">
      {skills.map((s) => (
        <li key={s} className={`rounded-full px-3 py-1 text-sm ${color}`}>
          {s}
        </li>
      ))}
    </ul>
  );
}

export function EmptyState({ text, href, cta }: { text: string; href?: string; cta?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-white p-6 text-center text-muted">
      <p>{text}</p>
      {href && cta && (
        <Link href={href} className="mt-3 inline-block font-medium text-accent hover:underline">
          {cta}
        </Link>
      )}
    </div>
  );
}

export function DemoNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
      Demo mode: no Gemini API key is set, so AI results are placeholders.
    </p>
  );
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });
}
