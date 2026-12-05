/**
 * A plain mutable object that the scroll handler sets and the 3D scene reads
 * every frame (with damping). Keeping it outside React avoids re-renders.
 */
export type RigState = {
  x: number // horizontal offset of the model (desktop only; mobile keeps it centred)
  y: number
  rotX: number
  rotY: number
  scale: number
  explode: number // 0 = assembled, 1 = every part pulled apart
  glow: number // CPU highlight pulse
  spin: number // 0..1, continuous idle spin
  // Focus: lifts a single part out of the board (0..1)
  fCpu: number
  fRam: number
  fSsd: number
  fGpu: number
  fPsu: number // also makes the power supply appear
  camX: number
  camY: number
  camZ: number
  lookY: number
}

const HALF_PI = Math.PI / 2

const BASE: RigState = {
  x: 0, y: 0, rotX: 0.2, rotY: -0.45, scale: 1, explode: 0, glow: 0, spin: 0,
  fCpu: 0, fRam: 0, fSsd: 0, fGpu: 0, fPsu: 0,
  camX: 0, camY: 0.4, camZ: 11.5, lookY: 0,
}
const k = (o: Partial<RigState>): RigState => ({ ...BASE, ...o })

/** One keyframe per slide, in the same order as `slides` in content.ts. */
export const KEYFRAMES: RigState[] = [
  // hero: centred, slightly tilted toward the viewer
  k({ y: -0.25, rotX: 0.28, scale: 0.9 }),
  // board: turns 90° on Y and slides right
  k({ x: 2.2, y: -0.1, rotX: 0.15, rotY: -0.45 + HALF_PI, scale: 0.95 }),
  // parts: exploded view on the left, CPU glows
  k({ x: -2.3, y: 0.15, rotX: 0.12, rotY: 0.38, scale: 0.85, explode: 1, glow: 1, camY: 0.6, camZ: 12.5 }),
  // cpu: cooler and CPU lift off, model on the right
  k({ x: 2.2, y: -0.45, rotX: 0.25, rotY: -0.35, scale: 0.92, fCpu: 1, glow: 1, camZ: 11.5 }),
  // ram: memory sticks rise, model on the left
  k({ x: -2.5, y: -0.3, rotX: 0.2, rotY: 0.55, scale: 0.88, fRam: 1, camZ: 11.5 }),
  // storage: tilted back so the flat M.2 SSD is visible, model on the right
  k({ x: 2.2, y: 0.1, rotX: 0.55, rotY: -0.3, scale: 1, fSsd: 1, camZ: 11 }),
  // gpu: card swings out with its fans facing us, model on the left
  k({ x: -2.4, y: 0.6, rotX: 0.15, rotY: 0.35, scale: 0.85, fGpu: 1, camZ: 12.5 }),
  // psu: the power supply appears under the board, model on the right
  k({ x: 2.2, y: 0.9, rotX: 0.2, rotY: -0.55, scale: 0.8, fPsu: 1, camZ: 12.5 }),
  // specs: board lies flat, camera pulls back to a top-down angle
  k({ y: -0.6, rotX: -HALF_PI, rotY: 0, explode: 0.35, camY: 13.5, camZ: 4.6, lookY: -0.4 }),
  // io devices: small, far back, slowly spinning
  k({ y: 0.4, rotX: 0.25, scale: 0.7, spin: 1, camZ: 14 }),
  // ask: settles and spins slowly
  k({ y: 0.2, rotX: 0.22, scale: 0.85, spin: 1, camZ: 12.5 }),
]

export const rig: RigState = { ...KEYFRAMES[0] }

const KEYS = Object.keys(BASE) as (keyof RigState)[]

/** Blend two keyframes into the rig (t in 0..1, already eased). */
export function blendInto(a: RigState, b: RigState, t: number) {
  for (const key of KEYS) rig[key] = a[key] + (b[key] - a[key]) * t
}

/** Pointer position in -1..1, written by a window listener. */
export const pointer = { x: 0, y: 0 }

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
