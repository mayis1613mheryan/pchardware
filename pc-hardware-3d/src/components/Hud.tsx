import { brand, slides } from '../lib/content'

type HudProps = { active: number; onNavigate: (index: number) => void }

export function Navbar({ active, onNavigate }: HudProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-20 md:px-10">
        <button
          type="button"
          onClick={() => onNavigate(0)}
          className="group flex items-center gap-3 text-sm font-semibold tracking-wide"
        >
          <span className="grid size-8 place-items-center rounded-lg border border-white/15 bg-white/5 backdrop-blur-md transition group-hover:border-accent/60">
            <span className="size-3 rounded-[3px] bg-accent shadow-[0_0_18px_#8b5cf6]" />
          </span>
          <span>{brand}</span>
        </button>

        <div className="flex items-center gap-2 md:gap-6">
          <span className="hidden font-display text-sm tabular-nums text-white/50 sm:inline">
            <span className="text-paper">{String(active + 1).padStart(2, '0')}</span> / {String(slides.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => onNavigate(slides.length - 1)}
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm backdrop-blur-md transition hover:border-accent hover:bg-accent/15"
          >
            {slides[slides.length - 1].nav}
          </button>
          <a
            href="accessories.html"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm backdrop-blur-md transition hover:border-accent hover:bg-accent/15"
          >
            Աքսեսուարներ
          </a>
        </div>
      </nav>
    </header>
  )
}

export function DotNav({ active, onNavigate }: HudProps) {
  return (
    <nav
      aria-label="Սլայդներ"
      className="fixed right-8 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3.5 md:flex"
    >
      {slides.map((s, i) => {
        const on = i === active
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onNavigate(i)}
            aria-label={s.nav}
            aria-current={on ? 'step' : undefined}
            className="group flex items-center gap-3"
          >
            <span
              className={`hidden text-xs transition-all duration-300 md:inline ${
                on ? 'translate-x-0 text-paper opacity-100' : 'translate-x-2 text-white/60 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'
              }`}
            >
              {s.nav}
            </span>
            <span
              className={`block rounded-full transition-all duration-500 ${
                on ? 'h-7 w-1.5 bg-accent shadow-[0_0_14px_#8b5cf6]' : 'h-1.5 w-1.5 bg-white/35 group-hover:bg-white/80'
              }`}
            />
          </button>
        )
      })}
    </nav>
  )
}
