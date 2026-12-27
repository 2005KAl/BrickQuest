import { Link } from 'react-router-dom'
import { AccountMenu } from '../components/AccountMenu'
import { AppShell } from '../components/AppShell'
import { useAuthStore } from '../store/authStore'

export function ProfilePage() {
  const player = useAuthStore((state) => state.player)
  const displayName = player?.username ?? player?.playerName ?? 'Player'

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl py-8 sm:py-12">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <Link
            className="text-sm font-bold text-slate-300 transition hover:text-white"
            to="/"
          >
            ← Back to level select
          </Link>
          <AccountMenu />
        </header>
        <section className="mt-10 rounded-[2rem] border border-white/10 bg-slate-950/65 p-6 shadow-2xl sm:p-9">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-cyan-200">
            Player profile
          </p>
          <div className="mt-5 flex items-center gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-cyan-200 to-violet-400 text-2xl font-black text-slate-950">
              {displayName.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <h1 className="text-2xl font-black text-white">{displayName}</h1>
              <p className="mt-1 text-sm text-slate-400">
                Your Brick Breaker Quest account
              </p>
            </div>
          </div>
          <dl className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Username
              </dt>
              <dd className="mt-2 break-all font-semibold text-white">
                {player?.username ?? '—'}
              </dd>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Email
              </dt>
              <dd className="mt-2 break-all font-semibold text-white">
                {player?.email ?? '—'}
              </dd>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:col-span-2">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Player since
              </dt>
              <dd className="mt-2 font-semibold text-white">
                {player
                  ? new Date(player.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : '—'}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </AppShell>
  )
}
