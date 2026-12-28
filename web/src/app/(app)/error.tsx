"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-white p-6 text-center">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="mt-1 text-muted">Please try again. If it keeps happening, log out and back in.</p>
      <button onClick={reset} className="mt-4 rounded-lg bg-brand px-4 py-2 text-white">
        Try again
      </button>
    </div>
  );
}
