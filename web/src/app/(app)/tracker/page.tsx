import Link from "next/link";
import { Card, EmptyState, PageTitle, formatDate } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { APPLICATION_STATUSES } from "@/lib/constants";
import { unwrap } from "@/lib/db";
import { deleteApplication } from "./actions";
import { AddApplicationForm, StatusSelect } from "./TrackerForms";

export default async function TrackerPage(props: PageProps<"/tracker">) {
  const { status: filter } = await props.searchParams;
  const { supabase } = await requireUser();

  let query = supabase
    .from("applications")
    .select("id, company, role, job_link, status, deadline, notes, match_id")
    .order("created_at", { ascending: false });
  if (typeof filter === "string" && filter) query = query.eq("status", filter);
  const apps = unwrap(await query);

  return (
    <>
      <PageTitle title="Application Tracker" subtitle="Every job you are applying to, in one place." />

      <Card className="mb-8">
        <h2 className="mb-4 font-semibold">Add an application</h2>
        <AddApplicationForm />
      </Card>

      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        {["", ...APPLICATION_STATUSES].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/tracker?status=${s}` : "/tracker"}
            className={`rounded-full px-3 py-1 capitalize ${
              (filter ?? "") === s ? "bg-brand text-white" : "border border-line bg-white"
            }`}
          >
            {s || "All"}
          </Link>
        ))}
      </div>

      {apps.length === 0 ? (
        <EmptyState text="No applications here yet." />
      ) : (
        <ul className="space-y-2">
          {apps.map((a) => (
            <li key={a.id} className="rounded-xl border border-line bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">
                    {a.role} <span className="text-muted">at</span> {a.company}
                  </p>
                  <p className="text-sm text-muted">
                    {a.deadline ? `Deadline ${formatDate(a.deadline)}` : "No deadline"}
                    {a.job_link && (
                      <>
                        {" · "}
                        <a href={a.job_link} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                          Job link
                        </a>
                      </>
                    )}
                    {a.match_id && (
                      <>
                        {" · "}
                        <Link href={`/match/${a.match_id}`} className="text-accent hover:underline">
                          CV match
                        </Link>
                      </>
                    )}
                  </p>
                  {a.notes && <p className="mt-1 truncate text-sm">{a.notes}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <StatusSelect id={a.id} status={a.status} />
                  <form action={deleteApplication.bind(null, a.id)}>
                    <button className="rounded-lg px-2 py-1 text-sm text-red-700 hover:bg-red-50">Delete</button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
