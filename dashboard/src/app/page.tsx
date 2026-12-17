import { getSession } from '@/lib/auth';
import DashboardClient from '@/components/DashboardClient';

export default async function HomePage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  const params = await searchParams;

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8 text-center">
          <h1 className="text-2xl font-bold text-white">Steal Time: Eclipse</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Sign in with Discord to manage embeds and ticket dropdowns.
          </p>
          {params.error && (
            <p className="mt-4 rounded-lg border border-red-800 bg-red-950/60 px-3 py-2 text-xs text-red-300">
              Login error: {params.error}
            </p>
          )}
          <a
            href="/api/auth/login"
            className="mt-6 inline-block w-full rounded-lg bg-[#5865F2] py-2.5 text-sm font-semibold text-white hover:bg-[#4752C4]"
          >
            Login with Discord
          </a>
        </div>
      </main>
    );
  }

  return <DashboardClient user={session} />;
}
