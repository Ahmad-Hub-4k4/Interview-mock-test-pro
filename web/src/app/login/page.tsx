import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./LoginForm";
import { signInWithGoogle } from "./actions";

export default async function LoginPage(props: PageProps<"/login">) {
  const { error } = await props.searchParams;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center p-4">
      <Link href="/" className="mb-6 text-center text-2xl font-bold">
        Career<span className="text-accent">Pulse</span>
      </Link>

      <div className="rounded-xl border border-line bg-white p-6">
        {!isSupabaseConfigured && (
          <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Supabase is not configured. Add the keys in <code>web/.env.local</code> (see web/README.md).
          </p>
        )}
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">Login failed. Please try again.</p>
        )}

        <form action={signInWithGoogle}>
          <button className="w-full rounded-lg border border-line py-2.5 font-medium hover:bg-brand-soft">
            Continue with Google
          </button>
        </form>

        <p className="my-4 text-center text-sm text-muted">or use email</p>
        <LoginForm />
      </div>
    </main>
  );
}
