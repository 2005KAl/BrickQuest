import { motion } from 'framer-motion'
import { AppShell } from '../components/AppShell'
import { GAME_NAME } from '../config/game'
import { useGameStore } from '../store/gameStore'

interface HomePageProps {
  onPlay: () => void
}

const steps = [
  {
    number: '01',
    title: 'Find your angle',
    description:
      'Guide the paddle and line up each return to keep the ball moving.',
    accent: 'text-cyan-300',
  },
  {
    number: '02',
    title: 'Break the pattern',
    description:
      'Send the ball through the colorful brick formation, one hit at a time.',
    accent: 'text-fuchsia-300',
  },
  {
    number: '03',
    title: 'Chase the next level',
    description:
      'Clear the board, protect your remaining lives, and keep the quest going.',
    accent: 'text-lime-300',
  },
]

const brickRows = [
  [
    'bg-fuchsia-400',
    'bg-violet-400',
    'bg-indigo-400',
    'bg-sky-400',
    'bg-cyan-300',
    'bg-lime-300',
  ],
  [
    'bg-violet-400',
    'bg-indigo-400',
    'bg-sky-400',
    'bg-cyan-300',
    'bg-lime-300',
    'bg-amber-300',
  ],
  [
    'bg-indigo-400',
    'bg-sky-400',
    'bg-cyan-300',
    'bg-lime-300',
    'bg-amber-300',
    'bg-rose-400',
  ],
]

function ArcadeArtwork() {
  return (
    <div
      aria-label="Illustration of a neon brick breaker game board"
      className="relative mx-auto aspect-[1.08/1] w-full max-w-[570px]"
      role="img"
    >
      <div className="absolute inset-[7%] rotate-[-3deg] rounded-[2rem] border border-cyan-200/10 bg-slate-900/70 shadow-[0_35px_100px_-35px_rgba(34,211,238,0.35)] backdrop-blur-xl" />
      <div className="absolute inset-[7%] overflow-hidden rounded-[2rem] border border-white/10 bg-[#0a1020]/95 p-5 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-lime-300 shadow-[0_0_12px_#bef264]" />
            <span className="text-[10px] font-bold tracking-[0.24em] text-slate-300 sm:text-xs">
              ARCADE MODE
            </span>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[9px] font-semibold tracking-[0.2em] text-cyan-200 sm:text-[10px]">
            LEVEL 01
          </span>
        </div>

        <div className="mt-[12%] space-y-2 sm:space-y-3">
          {brickRows.map((row, rowIndex) => (
            <div className="flex gap-2 sm:gap-3" key={rowIndex}>
              {row.map((color, brickIndex) => (
                <span
                  aria-hidden="true"
                  className={`h-3 flex-1 rounded-md ${color} shadow-[0_4px_18px_-8px_currentColor] sm:h-4`}
                  key={`${rowIndex}-${brickIndex}`}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="absolute bottom-[29%] left-1/2 h-12 w-12 -translate-x-1/2 rounded-full bg-cyan-300/20 blur-xl sm:h-16 sm:w-16" />
        <div className="absolute bottom-[31%] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-cyan-200 shadow-[0_0_20px_6px_rgba(103,232,249,0.55)] sm:h-4 sm:w-4" />
        <div className="absolute bottom-[13%] left-1/2 h-2 w-[30%] -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-400 via-cyan-200 to-lime-300 shadow-[0_0_28px_rgba(103,232,249,0.38)]" />
        <div className="absolute bottom-5 left-5 text-[9px] font-medium tracking-[0.16em] text-slate-500 sm:bottom-7 sm:left-8 sm:text-[10px]">
          READY WHEN YOU ARE
        </div>
      </div>

      <div className="absolute -right-1 top-[19%] flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/90 px-3 py-2 shadow-xl sm:-right-2 sm:px-4 sm:py-3">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-lime-300/15 text-sm text-lime-300">
          ✦
        </span>
        <span className="text-xs font-semibold text-slate-200">New run</span>
      </div>
      <div className="absolute -left-1 bottom-[20%] flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/90 px-3 py-2 shadow-xl sm:-left-3 sm:px-4 sm:py-3">
        <span className="h-2 w-2 rounded-full bg-fuchsia-300 shadow-[0_0_12px_#e879f9]" />
        <span className="text-xs font-semibold text-slate-200">
          Break the board
        </span>
      </div>
    </div>
  )
}

export function HomePage({ onPlay }: HomePageProps) {
  const reducedMotion = useGameStore((state) => state.reducedMotion)
  const toggleReducedMotion = useGameStore(
    (state) => state.toggleReducedMotion,
  )
  const motionDuration = reducedMotion ? 0 : 0.45

  return (
    <AppShell>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reducedMotion ? 0 : -12 }}
        initial={reducedMotion ? false : { opacity: 0, y: 18 }}
        transition={{ duration: motionDuration, ease: 'easeOut' }}
      >
        <header className="flex h-20 items-center justify-between border-b border-white/[0.07]">
          <a
            aria-label={`${GAME_NAME} home`}
            className="flex items-center gap-3"
            href="#top"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-200/20 bg-cyan-300/10 text-sm font-black text-cyan-200 shadow-[0_0_24px_rgba(34,211,238,0.13)]">
              BQ
            </span>
            <span className="hidden text-sm font-bold tracking-wide text-white sm:block">
              {GAME_NAME}
            </span>
          </a>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-8 md:flex"
          >
            <a
              className="text-sm text-slate-400 transition hover:text-white"
              href="#how-to-play"
            >
              How to play
            </a>
            <a
              className="text-sm text-slate-400 transition hover:text-white"
              href="#settings"
            >
              Settings
            </a>
          </nav>

          <button
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime-300 px-4 text-sm font-extrabold text-slate-950 shadow-[0_8px_28px_-10px_rgba(190,242,100,0.8)] transition hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-200 sm:px-5"
            onClick={onPlay}
            type="button"
          >
            <PlayIcon />
            <span>Play now</span>
          </button>
        </header>

        <section
          className="grid items-center gap-10 py-14 sm:py-20 lg:min-h-[640px] lg:grid-cols-[1fr_0.95fr] lg:gap-12 lg:py-12"
          id="top"
        >
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/15 bg-cyan-300/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-200 sm:text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#67e8f9]" />
              A fresh arcade quest
            </div>

            <h1 className="mt-7 max-w-2xl text-balance text-5xl font-black leading-[0.98] tracking-[-0.06em] text-white sm:text-6xl lg:text-7xl">
              {GAME_NAME}
              <span className="mt-3 block bg-gradient-to-r from-cyan-200 via-violet-300 to-fuchsia-300 bg-clip-text text-3xl leading-tight tracking-[-0.045em] text-transparent sm:text-4xl lg:text-5xl">
                Break through. Level up.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-slate-400 sm:text-lg sm:leading-8">
              A neon-soaked twist on the arcade classic. Find your rhythm,
              clear the bricks, and see how far your next run can go.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <motion.button
                className="inline-flex min-h-14 items-center gap-3 rounded-2xl bg-gradient-to-r from-lime-300 to-lime-200 px-6 text-base font-extrabold text-slate-950 shadow-[0_12px_36px_-14px_rgba(190,242,100,0.8)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-200"
                onClick={onPlay}
                type="button"
                whileHover={reducedMotion ? undefined : { scale: 1.035 }}
                whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              >
                <PlayIcon />
                Start your run
              </motion.button>
              <a
                className="inline-flex min-h-12 items-center rounded-xl px-3 text-sm font-semibold text-slate-300 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
                href="#how-to-play"
              >
                How to play <span aria-hidden="true" className="ml-2">↓</span>
              </a>
            </div>

            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/[0.08] pt-6">
              <FeatureNote label="Classic arcade" value="Easy to jump in" />
              <FeatureNote label="Quick rounds" value="One more try" />
              <FeatureNote label="Your next quest" value="Starts here" />
            </div>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute inset-10 rounded-full bg-cyan-300/10 blur-[90px]"
            />
            <ArcadeArtwork />
          </div>
        </section>

        <section
          className="scroll-mt-10 border-t border-white/[0.07] py-16 sm:py-20"
          id="how-to-play"
        >
          <SectionHeading
            eyebrow="The basics"
            title="How to play"
            description="Three simple moves between you and a very satisfying brick-shaped mess."
          />
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {steps.map((step) => (
              <article
                className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 transition hover:border-white/[0.15] hover:bg-white/[0.04] sm:p-7"
                key={step.number}
              >
                <span
                  className={`text-xs font-black tracking-[0.2em] ${step.accent}`}
                >
                  {step.number}
                </span>
                <h3 className="mt-5 text-lg font-bold text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="scroll-mt-10 border-t border-white/[0.07] py-16 sm:py-20"
          id="settings"
        >
          <SectionHeading
            eyebrow="Make it yours"
            title="Settings"
            description="Tune the interface now. More game preferences can be added as gameplay grows."
          />
          <div className="mt-9 grid gap-4 lg:grid-cols-2">
            <div className="flex items-center justify-between gap-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
              <div>
                <h3 className="font-bold text-white">Reduced motion</h3>
                <p className="mt-1 text-sm leading-6 text-slate-400">
                  Minimize screen transitions and button movement.
                </p>
              </div>
              <button
                aria-checked={reducedMotion}
                aria-label="Reduced motion"
                className={`relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200 ${
                  reducedMotion ? 'bg-cyan-300' : 'bg-slate-700'
                }`}
                onClick={toggleReducedMotion}
                role="switch"
                type="button"
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    reducedMotion ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center justify-between gap-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
              <div>
                <h3 className="font-bold text-white">Arcade audio</h3>
                <p className="mt-1 text-sm leading-6 text-slate-400">
                  Sound preferences will be available with the gameplay
                  experience.
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
                Coming soon
              </span>
            </div>
          </div>
        </section>

        <footer className="flex flex-col gap-3 border-t border-white/[0.07] py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>{GAME_NAME}</span>
          <span>Made for the love of one-more-round.</span>
        </footer>
      </motion.div>
    </AppShell>
  )
}

function FeatureNote({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-300">{value}</p>
    </div>
  )
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300 sm:text-xs">
        {eyebrow}
      </p>
      <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-6 text-slate-400 sm:text-base">
        {description}
      </p>
    </div>
  )
}

function PlayIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 fill-current"
      viewBox="0 0 16 16"
    >
      <path d="M4.6 2.8c0-.7.8-1.1 1.4-.7l7 4.7a1.4 1.4 0 0 1 0 2.4l-7 4.7c-.6.4-1.4 0-1.4-.7V2.8Z" />
    </svg>
  )
}
