import type { PropsWithChildren } from 'react'

export function AppShell({ children }: PropsWithChildren) {
  return (
    <main className="arcade-backdrop relative isolate min-h-screen overflow-hidden text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 arcade-grid opacity-50"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-48 top-24 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-[28rem] h-96 w-96 rounded-full bg-cyan-400/10 blur-[120px]"
      />
      <div className="relative z-10 mx-auto min-h-screen w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {children}
      </div>
    </main>
  )
}
