interface GameStatProps {
  label: string
  value: string
  accent: 'cyan' | 'lime' | 'violet'
}

const accentStyles = {
  cyan: 'text-cyan-200',
  lime: 'text-lime-200',
  violet: 'text-violet-200',
} satisfies Record<GameStatProps['accent'], string>

export function GameStat({ label, value, accent }: GameStatProps) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3 py-3.5 sm:px-5 sm:py-4">
      <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500 sm:text-[10px]">
        {label}
      </p>
      <p
        className={`mt-1 text-xl font-black tabular-nums tracking-wide sm:text-2xl ${accentStyles[accent]}`}
      >
        {value}
      </p>
    </div>
  )
}
