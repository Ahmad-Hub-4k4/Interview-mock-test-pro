import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-muted">It may have been deleted, or it belongs to another account.</p>
      <Link href="/dashboard" className="font-medium text-accent hover:underline">
        Go to dashboard
      </Link>
    </main>
  );
}
