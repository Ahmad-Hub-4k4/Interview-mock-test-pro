import { Card, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { PLAN_LIMITS, type Plan } from "@/lib/constants";
import { unwrap } from "@/lib/db";
import { monthlyUsage } from "@/lib/limits";
import { DeleteDataForm, ProfileForm } from "./ProfileForms";

export default async function ProfilePage() {
  const { supabase, user } = await requireUser();
  const [profile, usage] = await Promise.all([
    supabase.from("profiles").select("full_name, university, target_role, feedback_language, plan").eq("id", user.id).single().then(unwrap),
    monthlyUsage(supabase),
  ]);

  const plan = (profile.plan) as Plan;
  const limits = PLAN_LIMITS[plan];

  return (
    <>
      <PageTitle title="Profile" subtitle={user.email} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 font-semibold">Your details</h2>
          <ProfileForm
            profile={{
              full_name: profile.full_name ?? "",
              university: profile.university ?? "",
              target_role: profile.target_role ?? "",
              feedback_language: profile.feedback_language,
            }}
          />
        </Card>

        <Card>
          <h2 className="font-semibold">Plan: {plan === "pro" ? "Pro" : "Free"}</h2>
          <ul className="mt-3 space-y-1 text-sm text-muted">
            <li>CV matches this month: {usage.cv_match} / {limits.cv_match}</li>
            <li>Mock interviews this month: {usage.interview_start} / {limits.interview_start}</li>
            <li>Tracked applications: up to {limits.applications === Infinity ? "unlimited" : limits.applications}</li>
          </ul>
          {plan === "free" && (
            <p className="mt-3 text-sm text-muted">Pro (higher limits) is coming soon. Payments are not live yet.</p>
          )}
        </Card>

        <Card className="border-red-200 lg:col-span-3">
          <h2 className="font-semibold text-red-700">Delete all my data</h2>
          <p className="mb-4 mt-1 text-sm text-muted">
            Removes your CV files, matches, interviews and applications. This cannot be undone.
          </p>
          <DeleteDataForm />
        </Card>
      </div>
    </>
  );
}
