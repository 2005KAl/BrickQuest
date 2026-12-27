import type { PropsWithChildren } from 'react'
import { motion } from 'framer-motion'
import { AppShell } from './AppShell'
import { GAME_NAME } from '../config/game'

interface AuthLayoutProps extends PropsWithChildren {
  eyebrow: string
  title: string
  description: string
}

export function AuthLayout({
  children,
  eyebrow,
  title,
  description,
}: AuthLayoutProps) {
  return (
    <AppShell>
      <div className="grid min-h-screen place-items-center py-10 sm:py-14">
        <motion.section
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <div className="mb-7 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-xl font-black text-orange-950 shadow-lg shadow-orange-500/20">
              BQ
            </div>
            <p className="mt-4 text-[10px] font-black uppercase tracking-[0.3em] text-cyan-200">
              {GAME_NAME}
            </p>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-slate-950/75 p-6 shadow-[0_30px_90px_-40px_rgba(34,211,238,0.28)] backdrop-blur-xl sm:p-9">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-200">
              {eyebrow}
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-white">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {description}
            </p>
            <div className="mt-7">{children}</div>
          </div>
          <p className="mt-5 text-center text-xs text-slate-500">
            Your account keeps your arcade progress in sync.
          </p>
        </motion.section>
      </div>
    </AppShell>
  )
}
