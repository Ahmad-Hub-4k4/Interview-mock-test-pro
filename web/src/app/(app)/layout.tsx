import Link from "next/link";
import { NavLinks } from "@/components/NavLinks";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/app/login/actions";

// Layout for every logged-in page.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between">
            <Link href="/dashboard" className="text-lg font-bold">
              Career<span className="text-accent">Pulse</span>
            </Link>
            <form action={signOut} className="sm:hidden">
              <button className="text-sm text-muted hover:text-brand">Log out</button>
            </form>
          </div>
          <div className="flex items-center gap-3">
            <NavLinks />
            <form action={signOut} className="hidden sm:block">
              <button className="text-sm text-muted hover:text-brand">Log out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:py-8">{children}</main>
    </div>
  );
}
