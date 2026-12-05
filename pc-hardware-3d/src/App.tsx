import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { Scene } from './components/Scene'
import { Loader } from './components/Loader'
import { DotNav, Navbar } from './components/Hud'
import { Sections } from './components/Sections'
import { KEYFRAMES, blendInto, pointer, prefersReducedMotion } from './lib/rig'

gsap.registerPlugin(ScrollTrigger)

export default function App() {
  const [sceneReady, setSceneReady] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [active, setActive] = useState(0)
  const lenisRef = useRef<Lenis | null>(null)

  // Keep the page at the top while the loader is showing.
  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
  }, [])

  // Pointer for the mouse-tilt parallax (window-level, so it works under the HTML layer).
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  // Smooth scrolling + every scroll-driven animation. Starts once the loader is gone.
  useLayoutEffect(() => {
    if (!revealed) return
    const reduced = prefersReducedMotion()

    let lenis: Lenis | null = null
    const tick = (time: number) => lenis?.raf(time * 1000)
    if (!reduced) {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 })
      lenis.on('scroll', ScrollTrigger.update)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
      lenisRef.current = lenis
    }

    const ctx = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('[data-slide]')

      // 1) The 3D rig: blend between the keyframes of the two slides around the
      //    scroll position. Measured from real offsets, so taller slides on mobile still line up.
      const ease = gsap.parseEase('power2.inOut')
      let tops: number[] = []
      const measure = () => {
        tops = sections.map((s) => s.getBoundingClientRect().top + window.scrollY)
      }
      const apply = () => {
        const y = window.scrollY
        const last = KEYFRAMES.length - 1
        let i = 0
        while (i < last && tops[i + 1] !== undefined && y >= tops[i + 1]) i++
        if (i >= last) return blendInto(KEYFRAMES[last], KEYFRAMES[last], 0)
        const span = Math.max(1, tops[i + 1] - tops[i])
        blendInto(KEYFRAMES[i], KEYFRAMES[i + 1], ease(gsap.utils.clamp(0, 1, (y - tops[i]) / span)))
      }
      ScrollTrigger.create({
        trigger: '#main',
        start: 'top top',
        end: 'bottom bottom',
        onRefresh: () => {
          measure()
          apply()
        },
        onUpdate: apply,
      })

      sections.forEach((section, i) => {
        const inner = section.querySelector<HTMLElement>('[data-slide-inner]')
        const items = section.querySelectorAll<HTMLElement>('[data-reveal]')

        // 2) Text enters: slide up + fade, staggered.
        gsap.fromTo(
          items,
          { y: reduced ? 0 : 60, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: { trigger: section, start: 'top 65%', toggleActions: 'play none none reverse' },
          },
        )

        // 3) Slide leaves: drifts up and fades as the next one arrives (not on the last slide).
        if (inner && i < sections.length - 1 && !reduced) {
          gsap.to(inner, {
            y: -90,
            opacity: 0,
            ease: 'none',
            scrollTrigger: { trigger: section, start: 'bottom 75%', end: 'bottom 15%', scrub: true },
          })
        }

        // 4) Active slide for the HUD.
        ScrollTrigger.create({
          trigger: section,
          start: 'top center',
          end: 'bottom center',
          onToggle: (self) => self.isActive && setActive(i),
        })
      })

      // 5) Parallax: elements with data-speed drift at different rates.
      if (!reduced) {
        gsap.utils.toArray<HTMLElement>('[data-speed]').forEach((el) => {
          const speed = parseFloat(el.dataset.speed || '0.5')
          gsap.fromTo(
            el,
            { yPercent: speed * 40 },
            {
              yPercent: -speed * 40,
              ease: 'none',
              scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true },
            },
          )
        })
      }
    })

    ScrollTrigger.refresh()

    return () => {
      ctx.revert() // kills every tween and ScrollTrigger made above
      gsap.ticker.remove(tick)
      lenis?.destroy()
      lenisRef.current = null
    }
  }, [revealed])

  const navigate = useCallback((i: number) => {
    const target = document.querySelectorAll<HTMLElement>('[data-slide]')[i]
    if (!target) return
    if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 1.6 })
    else target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [])

  return (
    <>
      <Scene onReady={() => setSceneReady(true)} />
      <Loader sceneReady={sceneReady} onDone={() => setRevealed(true)} />
      <Navbar active={active} onNavigate={navigate} />
      <DotNav active={active} onNavigate={navigate} />
      <Sections onNavigate={navigate} />
    </>
  )
}
