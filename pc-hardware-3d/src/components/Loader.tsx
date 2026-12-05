import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { loading } from '../lib/content'

/**
 * Full-screen loading screen. Waits for (a) the canvas to be ready and
 * (b) every asset tracked by three's loading manager (the HDRI) to finish.
 */
export function Loader({ sceneReady, onDone }: { sceneReady: boolean; onDone: () => void }) {
  const { active, progress } = useProgress()
  const [shown, setShown] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(false)

  // Animate the displayed number toward the real progress.
  const target = sceneReady ? (active ? Math.max(progress, 40) : 100) : Math.min(progress, 30)
  useEffect(() => {
    let raf = 0
    const tick = () => {
      setShown((s) => {
        const next = s + (target - s) * 0.12
        return Math.abs(target - next) < 0.5 ? target : next
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])

  useEffect(() => {
    if (shown >= 100 && !leaving) {
      const t1 = setTimeout(() => {
        setLeaving(true)
        onDone()
      }, 250)
      return () => clearTimeout(t1)
    }
  }, [shown, leaving, onDone])

  // Safety net: never trap the visitor behind the loader.
  useEffect(() => {
    const t = setTimeout(() => setShown(100), 8000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => setGone(true), 900)
    return () => clearTimeout(t)
  }, [leaving])

  if (gone) return null

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink transition-opacity duration-700 ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="font-display text-6xl font-semibold tabular-nums tracking-tight md:text-8xl">
        {Math.round(shown)}
        <span className="text-accent">%</span>
      </div>
      <div className="mt-6 h-px w-56 overflow-hidden bg-white/10">
        <div className="h-full bg-accent transition-[width] duration-150" style={{ width: `${shown}%` }} />
      </div>
      <p className="mt-5 text-sm text-white/55">{loading}</p>
    </div>
  )
}
