import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

export function AccountMenu() {
  const player = useAuthStore((state) => state.player)
  const logout = useAuthStore((state) => state.logout)
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const handleLogout = async () => {
    if (isLoggingOut) {
      return
    }
    setIsLoggingOut(true)
    setLogoutError('')
    try {
      await logout()
      navigate('/login', {
        replace: true,
        state: { notice: 'You have signed out.' },
      })
    } catch {
      setLogoutError(
        'The server could not confirm logout. You are still signed in; try again when your connection is restored.',
      )
    } finally {
      setIsLoggingOut(false)
    }
  }

  const displayName = player?.username ?? player?.playerName ?? 'Player'

  return (
    <>
      <div className="flex items-center gap-2">
        <Link
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-bold text-slate-200 transition hover:border-cyan-200/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
          to="/profile"
        >
          <span
            aria-hidden="true"
            className="grid h-6 w-6 place-items-center rounded-lg bg-cyan-200/15 text-[10px] font-black text-cyan-100"
          >
            {displayName.slice(0, 1).toUpperCase()}
          </span>
          <span className="hidden max-w-24 truncate sm:inline">{displayName}</span>
          <span className="sm:hidden">Profile</span>
        </Link>
        <button
          className="min-h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-bold text-slate-300 transition hover:border-rose-200/30 hover:text-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-200 disabled:cursor-wait disabled:opacity-60"
          disabled={isLoggingOut}
          onClick={() => void handleLogout()}
          type="button"
        >
          {isLoggingOut ? 'Signing out…' : 'Log out'}
        </button>
      </div>
      {logoutError && (
        <p
          aria-live="polite"
          className="basis-full text-xs text-rose-200"
          role="status"
        >
          {logoutError}
        </p>
      )}
    </>
  )
}
