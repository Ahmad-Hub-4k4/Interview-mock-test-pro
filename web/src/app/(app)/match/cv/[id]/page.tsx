import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { ATS_LIMITS, checkReadability } from "@/lib/cv-check";
import { isUuid, unwrap } from "@/lib/db";
import { CvDetailsSchema } from "@/lib/schemas";
import { ReadCvForm, ReviewForm } from "./ReviewForm";

export default async function CvReviewPage(props: PageProps<"/match/cv/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();
  if (!isUuid(id)) notFound();
  const cv = await supabase
    .from("cv_documents")
    .select("id, file_name, extracted_text, parsed, text_source")
    .eq("id", id)
    .maybeSingle()
    .then(unwrap);
  if (!cv) notFound();

  const details = CvDetailsSchema.safeParse(cv.parsed);
  const fromScan = cv.text_source === "scan";

  return (
    <>
      <Link href="/match" className="text-sm text-accent hover:underline">
        ← CV Match
      </Link>
      <PageTitle title="Check your CV details" subtitle={cv.file_name} />

      {fromScan && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          This CV was read from a scan by AI, so some words can be wrong. Please check carefully: open &quot;Text we read
          from your CV&quot; below and compare it with your CV. If it is wrong, upload a text PDF or DOCX.
        </p>
      )}

      {details.success ? (
        <>
          <ReviewForm cvId={cv.id} cvText={cv.extracted_text} details={details.data} />
          <Card className="mt-6">
            <h2 className="mb-1 font-semibold">Can CV software read it?</h2>
            <ul className="my-3 space-y-1 text-sm">
              {checkReadability(cv.extracted_text, fromScan, details.data).map((o) => (
                <li key={o.text} className="flex gap-2">
                  <span className={o.ok ? "text-green-700" : "text-amber-700"}>{o.ok ? "OK" : "Check"}</span>
                  <span>{o.text}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">{ATS_LIMITS}</p>
          </Card>
        </>
      ) : (
        <Card>
          <p className="mb-4">This CV was uploaded before the review step existed. Its details must be read once first.</p>
          <ReadCvForm cvId={cv.id} />
        </Card>
      )}

      <Card className="mt-6">
        <details>
          <summary className="cursor-pointer font-semibold">Text we read from your CV</summary>
          <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap font-sans text-sm">{cv.extracted_text}</pre>
        </details>
      </Card>
    </>
  );
}
