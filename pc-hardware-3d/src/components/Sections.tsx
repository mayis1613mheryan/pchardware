import { useState, type FormEvent, type ReactNode } from 'react'
import {
  ask,
  cpu,
  exploded,
  feature,
  gpu,
  hero,
  peripherals,
  psu,
  ram,
  slides,
  specs,
  storage,
  type Fact,
} from '../lib/content'

/** On mobile the model stays centred, so text sits on a translucent card. */
const mobileCard =
  'max-md:rounded-2xl max-md:border max-md:border-white/10 max-md:bg-black/55 max-md:p-6 max-md:backdrop-blur-md'

/**
 * Sections ignore the pointer so the 3D parts behind them can be hovered;
 * the text blocks themselves opt back in with pointer-events-auto.
 */
function Slide({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section
      id={id}
      data-slide
      className="pointer-events-none relative z-10 flex min-h-svh w-full items-center py-24 md:h-svh md:min-h-[680px] md:py-0"
    >
      <div data-slide-inner className={`mx-auto w-full max-w-7xl px-5 md:px-10 ${className}`}>
        {children}
      </div>
    </section>
  )
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p data-reveal className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent-soft">
      <span className="h-px w-8 bg-accent" />
      {children}
    </p>
  )
}

function Title({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <h2 data-reveal className={`text-3xl font-bold leading-tight tracking-tight md:text-[2.6rem] ${className}`}>
      {children}
    </h2>
  )
}

function Body({ children }: { children: ReactNode }) {
  return (
    <p data-reveal className="mt-5 text-[15px] leading-relaxed text-white/70">
      {children}
    </p>
  )
}

function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl className="mt-7 grid gap-3 sm:grid-cols-2">
      {facts.map((f) => (
        <div
          data-reveal
          key={f.title}
          className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md transition hover:border-accent/50"
        >
          <dt className="flex items-center gap-2 text-sm font-semibold">
            <span className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_#8b5cf6]" />
            {f.title}
          </dt>
          <dd className="mt-1.5 text-[13px] leading-relaxed text-white/60">{f.text}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A detail slide: text column on one side, the model on the other. */
function DetailSlide({
  index,
  side,
  data,
  children,
}: {
  index: number
  side: 'left' | 'right'
  data: { eyebrow: string; title: string; body: string; facts?: Fact[] }
  children?: ReactNode
}) {
  return (
    <Slide id={slides[index].id} className={side === 'right' ? 'flex justify-end' : ''}>
      <div className={`pointer-events-auto max-w-xl ${mobileCard}`}>
        <Eyebrow>{data.eyebrow}</Eyebrow>
        <Title>{data.title}</Title>
        <Body>{data.body}</Body>
        {data.facts && <Facts facts={data.facts} />}
        {children}
      </div>
    </Slide>
  )
}

export function Sections({ onNavigate }: { onNavigate: (i: number) => void }) {
  const [sent, setSent] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    // No backend is wired up: connect this to your form service or API.
    setSent(true)
  }

  return (
    <main id="main" className="pointer-events-none relative">
      {/* Hero */}
      <Slide id={slides[0].id} className="flex flex-col items-center text-center">
        <div className="pointer-events-auto flex flex-col items-center">
          <Eyebrow>{hero.eyebrow}</Eyebrow>
          <h1
            data-reveal
            className="max-w-4xl text-5xl font-bold leading-[1.05] tracking-tight [text-shadow:0_4px_40px_rgba(9,9,11,.85)] md:text-7xl"
          >
            {hero.title}
          </h1>
          <p
            data-reveal
            className="mt-6 max-w-xl rounded-2xl bg-ink/40 px-4 py-2 text-base text-white/80 backdrop-blur-sm md:text-lg"
          >
            {hero.subtitle}
          </p>
          <button
            data-reveal
            type="button"
            onClick={() => onNavigate(1)}
            className="mt-9 rounded-full bg-paper px-7 py-3.5 text-sm font-semibold text-ink shadow-[0_0_40px_rgba(139,92,246,.35)] transition hover:bg-accent hover:text-paper"
          >
            {hero.cta}
          </button>
          <p data-reveal className="mt-4 hidden text-xs text-white/45 md:block">
            {hero.hoverHint}
          </p>
        </div>
        <div data-reveal className="absolute bottom-10 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 text-xs text-white/50">
          {hero.scrollHint}
          <span className="relative h-10 w-px overflow-hidden bg-white/15">
            <span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollhint_1.8s_ease-in-out_infinite] bg-accent" />
          </span>
        </div>
      </Slide>

      {/* Motherboard */}
      <Slide id={slides[1].id}>
        <div className={`pointer-events-auto max-w-md ${mobileCard}`}>
          <Eyebrow>{feature.eyebrow}</Eyebrow>
          <Title>{feature.title}</Title>
          <Body>{feature.body}</Body>
          <ul className="mt-8 space-y-3" data-speed="0.6">
            {feature.points.map((p) => (
              <li data-reveal key={p} className="flex items-center gap-3 text-sm text-white/85">
                <span className="size-1.5 shrink-0 rounded-full bg-accent shadow-[0_0_10px_#8b5cf6]" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </Slide>

      {/* Exploded view */}
      <Slide id={slides[2].id} className="flex justify-end">
        <div className={`pointer-events-auto max-w-md ${mobileCard}`}>
          <Eyebrow>{exploded.eyebrow}</Eyebrow>
          <Title>{exploded.title}</Title>
          <Body>{exploded.body}</Body>
          <p
            data-reveal
            data-speed="0.8"
            className="mt-8 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent-soft"
          >
            {exploded.highlight}
          </p>
        </div>
      </Slide>

      <DetailSlide index={3} side="left" data={cpu} />
      <DetailSlide index={4} side="right" data={ram} />

      {/* Storage: comparison table */}
      <DetailSlide index={5} side="left" data={storage}>
        <div data-reveal className="mt-7 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.04] backdrop-blur-md">
          <table className="w-full min-w-[460px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-white/10 text-white/50">
                {storage.table.head.map((h) => (
                  <th key={h} scope="col" className="px-3 py-2.5 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {storage.table.rows.map((r) => (
                <tr key={r[0]} className="border-b border-white/5 last:border-0">
                  {r.map((c, j) =>
                    j === 0 ? (
                      <th key={j} scope="row" className="px-3 py-2.5 font-semibold text-accent-soft">
                        {c}
                      </th>
                    ) : (
                      <td key={j} className="px-3 py-2.5 text-white/70">
                        {c}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DetailSlide>

      <DetailSlide index={6} side="right" data={gpu} />
      <DetailSlide index={7} side="left" data={psu} />

      {/* Main parts: glass cards, top-down camera */}
      <Slide id={slides[8].id} className="flex flex-col items-center text-center">
        <div className="pointer-events-auto flex w-full flex-col items-center">
          <Eyebrow>{specs.eyebrow}</Eyebrow>
          <Title className="max-w-3xl [text-shadow:0_4px_30px_rgba(9,9,11,.9)]">{specs.title}</Title>
          <div className="mt-12 grid w-full gap-5 md:grid-cols-3">
            {specs.cards.map((c, i) => (
              <article
                data-reveal
                data-speed={String(0.4 + i * 0.25)}
                key={c.tag}
                className="rounded-2xl border border-white/10 bg-white/5 p-6 text-left backdrop-blur-md transition hover:border-accent/50 hover:bg-white/[0.08]"
              >
                <span className="font-display text-xs font-semibold tracking-[0.2em] text-accent-soft">{c.tag}</span>
                <h3 className="mt-3 text-xl font-semibold">{c.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/65">{c.body}</p>
              </article>
            ))}
          </div>
        </div>
      </Slide>

      {/* Input and output devices */}
      <Slide id={slides[9].id} className="flex flex-col items-center text-center">
        <div className="pointer-events-auto flex w-full max-w-4xl flex-col items-center">
          <Eyebrow>{peripherals.eyebrow}</Eyebrow>
          <Title className="[text-shadow:0_4px_30px_rgba(9,9,11,.9)]">{peripherals.title}</Title>
          <p data-reveal className="mt-5 max-w-2xl rounded-2xl bg-ink/40 px-4 py-2 text-[15px] text-white/75 backdrop-blur-sm">
            {peripherals.body}
          </p>
          <div className="mt-10 grid w-full gap-5 text-left md:grid-cols-2">
            {[peripherals.input, peripherals.output].map((g, gi) => (
              <div
                data-reveal
                key={g.title}
                className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md"
              >
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <span className="font-display text-accent-soft">{gi === 0 ? '→' : '←'}</span>
                  {g.title}
                </h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {g.items.map((it) => (
                    <li key={it} className="rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-sm text-white/80">
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p data-reveal className="mt-6 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent-soft">
            {peripherals.note}
          </p>
        </div>
      </Slide>

      {/* Questions form */}
      <Slide id={slides[10].id} className="flex flex-col items-center text-center">
        <div className={`pointer-events-auto w-full max-w-lg ${mobileCard}`}>
          <Eyebrow>{ask.eyebrow}</Eyebrow>
          <Title className="[text-shadow:0_4px_30px_rgba(9,9,11,.9)]">{ask.title}</Title>
          <p data-reveal className="mx-auto mt-5 max-w-md text-white/70">
            {ask.body}
          </p>
          {sent ? (
            <p className="mt-10 rounded-2xl border border-accent/40 bg-accent/10 p-6 text-accent-soft" role="status">
              {ask.thanks}
            </p>
          ) : (
            <form
              data-reveal
              onSubmit={submit}
              className="mt-10 space-y-3 rounded-2xl border border-white/10 bg-ink/60 p-5 text-left backdrop-blur-md"
            >
              <label className="block text-xs text-white/55">
                {ask.nameLabel}
                <input
                  required
                  name="name"
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-paper outline-none transition focus:border-accent"
                />
              </label>
              <label className="block text-xs text-white/55">
                {ask.questionLabel}
                <textarea
                  required
                  name="question"
                  rows={3}
                  data-lenis-prevent
                  className="mt-1.5 w-full resize-none rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-paper outline-none transition focus:border-accent"
                />
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-paper transition hover:bg-violet-400"
              >
                {ask.submit}
              </button>
            </form>
          )}
        </div>
      </Slide>
    </main>
  )
}
