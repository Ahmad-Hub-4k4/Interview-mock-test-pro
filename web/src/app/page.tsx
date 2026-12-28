import Link from "next/link";

const FEATURES = [
  { title: "CV vs Job Match", text: "Upload your CV, paste a job description, and see your match score and missing skills." },
  { title: "AI Mock Interview", text: "Practise 5 questions built from your skill gaps. Get rubric scores and a better sample answer." },
  { title: "Application Tracker", text: "Keep every job you apply to in one list with status and deadlines." },
  { title: "Progress Dashboard", text: "Watch your match and interview scores improve, and see what to do next." },
];

export default function Home() {
  return (
    <main className="flex-1">
      <header className="mx-auto flex max-w-5xl items-center justify-between p-4">
        <span className="text-xl font-bold">
          Career<span className="text-accent">Pulse</span>
        </span>
        <Link href="/login" className="rounded-lg px-4 py-2 font-medium hover:bg-brand-soft">
          Log in
        </Link>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-12 text-center sm:py-20">
        <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
          Get job-ready with AI,
          <br className="hidden sm:block" /> built for students in Pakistan
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">
          Find the gaps between your CV and the job, practise the interview, and track every application.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-block rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand/90"
        >
          Get started free
        </Link>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-4 pb-16 sm:grid-cols-2">
        {FEATURES.map((f, i) => (
          <div key={f.title} className="rounded-xl border border-line bg-white p-6">
            <span className="text-sm font-semibold text-accent">Step {i + 1}</span>
            <h2 className="mt-1 text-lg font-semibold">{f.title}</h2>
            <p className="mt-2 text-muted">{f.text}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-line p-6 text-center text-sm text-muted">
        CareerPulse is an early MVP. AI feedback can be wrong, so always use your own judgement.
      </footer>
    </main>
  );
}
