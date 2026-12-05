# Համակարգչի սարքավորում — 3D scrollytelling

An interactive 3D scrollytelling site about PC hardware, built with Vite, React and TypeScript.
A procedural motherboard (CPU, RAM, GPU, M.2 SSD, chipset, I/O) reacts to scrolling.

## Run

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the build
```

Needs Node 20+.

## Stack

- **3D:** three, @react-three/fiber, @react-three/drei (Environment, Sparkles, ContactShadows, Html labels)
- **Scroll:** GSAP + ScrollTrigger, Lenis (the `lenis` package, the current name of `@studio-freight/lenis`)
- **Styles:** Tailwind CSS v4 (`@tailwindcss/vite`)

## Where things are

| File | What it does |
| --- | --- |
| `src/lib/content.ts` | All the text. Edit or translate it here |
| `src/lib/rig.ts` | One 3D keyframe per slide: position, rotation, explode amount, camera |
| `src/components/PCModel.tsx` | Procedural motherboard, MeshPhysicalMaterial, exploded view, fans, part labels |
| `src/components/Scene.tsx` | Fixed canvas (`dpr={[1, 2]}`), lights, HDRI, particles, shadows |
| `src/App.tsx` | Lenis + ScrollTrigger setup, text reveals, parallax, active slide. Everything is cleaned up on unmount |
| `src/components/Hud.tsx` | Top navbar and right-side dot navigation |
| `src/components/Loader.tsx` | Loading screen with progress |
| `src/components/Sections.tsx` | The five 100vh slides |

## Slides

1. **Hero:** model centred, floats and tilts with the mouse.
2. **Motherboard:** text on the left, model turns 90° and moves right.
3. **Components:** exploded view, every part pulled out with a label, CPU glows.
4. **CPU:** the cooler and the CPU lift off the socket.
5. **RAM:** the memory sticks rise out of their slots.
6. **Storage:** the M.2 SSD lifts; HDD / SATA SSD / NVMe comparison table.
7. **GPU:** the graphics card swings out with its fans toward the viewer.
8. **Power supply:** a PSU grows in under the board with its 24-pin cable.
9. **Main parts:** glass cards, the board lies flat with a top-down camera.
10. **Input and output devices:** two groups of devices; the model spins in the background.
11. **Ask a question:** form; the model spins slowly.

Hover (or tap) a part of the model to see its name and what it does.
On screens narrower than 768px the model stays centred behind translucent text cards and the dot navigation is hidden.
With "reduce motion" turned on, smooth scrolling, floating and spinning are off.

## Adding or reordering slides

`slides` in `content.ts`, the sections in `Sections.tsx` and `KEYFRAMES` in `rig.ts` are kept in the same order.
The scroll position is mapped onto the keyframes using the real position of each section, so slides of different heights still line up.

## Notes

- **The form has no backend.** It only shows a thank-you message. Connect `submit` in
  `Sections.tsx` to your form service or API.
- **HDRI:** `<Environment preset="city" />` loads its HDR from a CDN. If that fails (offline),
  the scene falls back to a built-in studio environment made of Lightformers.
- **Fonts:** Noto Sans Armenian and Space Grotesk from Google Fonts (see `index.html`).
- To use a real `.glb` model, load it with drei's `useGLTF` in place of `<PCModel />` and keep `rig.ts`
  for the scroll choreography.
