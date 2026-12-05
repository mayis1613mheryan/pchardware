import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { pointer, prefersReducedMotion, rig } from '../lib/rig'
import { partLabels } from '../lib/content'

const ACCENT = '#8b5cf6'
const { damp, clamp } = THREE.MathUtils
const smooth = (e: number) => e * e * (3 - 2 * e)

type FocusKey = 'cpu' | 'ram' | 'ssd' | 'gpu' | 'psu'

/** Damped copies of the rig that the parts read every frame. */
const live = {
  explode: 0,
  glow: 0,
  focus: { cpu: 0, ram: 0, ssd: 0, gpu: 0, psu: 0 } as Record<FocusKey, number>,
}

/* ---------------------------------------------------------------- materials */

function useMaterials() {
  return useMemo(() => {
    const pcb = new THREE.MeshPhysicalMaterial({
      color: '#18122c',
      roughness: 0.45,
      metalness: 0.25,
      clearcoat: 0.9,
      clearcoatRoughness: 0.25,
      iridescence: 0.45,
      iridescenceIOR: 1.35,
    })
    const metal = new THREE.MeshPhysicalMaterial({ color: '#cfd2dc', metalness: 1, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.15 })
    const brushed = new THREE.MeshPhysicalMaterial({ color: '#9ea2ae', metalness: 1, roughness: 0.42 })
    const darkMetal = new THREE.MeshPhysicalMaterial({ color: '#2b2a35', metalness: 0.9, roughness: 0.32, clearcoat: 0.4 })
    const plastic = new THREE.MeshPhysicalMaterial({ color: '#111116', roughness: 0.55, clearcoat: 0.3 })
    const greyPlastic = new THREE.MeshPhysicalMaterial({ color: '#3a3a44', roughness: 0.6 })
    const shroud = new THREE.MeshPhysicalMaterial({
      color: '#15151c',
      metalness: 0.6,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      iridescence: 0.25,
    })
    const substrate = new THREE.MeshPhysicalMaterial({ color: '#1d3a2b', roughness: 0.5, clearcoat: 0.5 })
    const gold = new THREE.MeshPhysicalMaterial({ color: '#d6a945', metalness: 1, roughness: 0.28 })
    const copper = new THREE.MeshPhysicalMaterial({ color: '#c87a4a', metalness: 1, roughness: 0.25, clearcoat: 0.5 })
    const chip = new THREE.MeshPhysicalMaterial({ color: '#0c0c10', roughness: 0.35, clearcoat: 0.6 })
    const glowMat = new THREE.MeshStandardMaterial({ color: ACCENT, emissive: ACCENT, emissiveIntensity: 2, toneMapped: false })
    const traceMat = new THREE.MeshStandardMaterial({ color: '#6d4bd1', emissive: ACCENT, emissiveIntensity: 0.55, roughness: 0.4 })
    const cpuGlow = new THREE.MeshStandardMaterial({
      color: ACCENT,
      emissive: ACCENT,
      emissiveIntensity: 0,
      toneMapped: false,
      transparent: true,
      opacity: 0,
    })
    const cable = new THREE.MeshPhysicalMaterial({ color: '#1b1b22', roughness: 0.6, transparent: true, opacity: 0 })
    const cableGlow = new THREE.MeshStandardMaterial({
      color: ACCENT,
      emissive: ACCENT,
      emissiveIntensity: 1.6,
      toneMapped: false,
      transparent: true,
      opacity: 0,
    })
    return {
      pcb, metal, brushed, darkMetal, plastic, greyPlastic, shroud, substrate, gold, copper, chip,
      glowMat, traceMat, cpuGlow, cable, cableGlow,
    }
  }, [])
}

type Mats = ReturnType<typeof useMaterials>

/* ------------------------------------------------------------------ helpers */

/** Many identical boxes in one draw call. */
function Boxes({
  items,
  size,
  material,
}: {
  items: [number, number, number][]
  size: [number, number, number]
  material: THREE.Material
}) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    items.forEach((p, i) => {
      m.makeTranslation(p[0], p[1], p[2])
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [items])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} material={material}>
      <boxGeometry args={size} />
    </instancedMesh>
  )
}

const range = (n: number, f: (i: number) => [number, number, number]) => Array.from({ length: n }, (_, i) => f(i))

/* -------------------------------------------------------------------- parts */

type PartProps = {
  position: [number, number, number]
  /** Where the part moves (relative) when exploded or focused. */
  offset: [number, number, number]
  focus?: FocusKey
  label?: { name: string; info: string }
  labelAt?: [number, number, number]
  /** Scale the part in from 0 with its focus value (used by the power supply). */
  appear?: boolean
  children: ReactNode
  onAmount?: (group: THREE.Group, k: number) => void
}

function Part({ position, offset, focus, label, labelAt = [0, 0.45, 0.3], appear, children, onAmount }: PartProps) {
  const group = useRef<THREE.Group>(null!)
  const labelRef = useRef<HTMLDivElement>(null)
  const hoverRef = useRef(false)
  const [hovered, setHovered] = useState(false)
  const hoverScale = useRef(1)

  const setHover = (v: boolean) => {
    hoverRef.current = v
    setHovered(v)
    document.body.style.cursor = v ? 'pointer' : ''
  }

  useFrame((_, dt) => {
    const f = focus ? live.focus[focus] : 0
    const raw = appear ? f : Math.max(live.explode, f)
    const k = smooth(clamp(raw, 0, 1))
    group.current.position.set(position[0] + offset[0] * k, position[1] + offset[1] * k, position[2] + offset[2] * k)
    onAmount?.(group.current, k)

    hoverScale.current = damp(hoverScale.current, hoverRef.current ? 1.06 : 1, 10, dt)
    const s = (appear ? smooth(clamp(f, 0, 1)) : 1) * hoverScale.current
    group.current.scale.setScalar(Math.max(s, 0.0001))
    group.current.visible = s > 0.002

    if (labelRef.current) {
      const shown = Math.max(clamp((raw - 0.55) / 0.35, 0, 1), hoverRef.current ? 1 : 0)
      labelRef.current.style.opacity = String(appear ? shown * smooth(clamp(f, 0, 1)) : shown)
    }
  })

  const handlers = label
    ? {
        onPointerOver: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          setHover(true)
        },
        onPointerOut: () => setHover(false),
        onClick: (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation()
          setHover(!hoverRef.current) // tap-to-toggle on touch screens
        },
      }
    : {}

  return (
    <group ref={group} position={position} {...handlers}>
      {children}
      {label && (
        <Html position={labelAt} center zIndexRange={[5, 0]}>
          <div
            ref={labelRef}
            className="part-label rounded-xl border border-white/15 bg-black/65 px-3 py-1.5 text-[13px] font-medium text-paper backdrop-blur-md"
            style={{ opacity: 0 }}
          >
            <div>
              <span className="mr-1.5 inline-block size-1.5 rounded-full bg-accent align-middle" />
              {label.name}
            </div>
            {hovered && <div className="mt-0.5 max-w-56 whitespace-normal text-[12px] font-normal text-white/65">{label.info}</div>}
          </div>
        </Html>
      )}
    </group>
  )
}

/** Thin glowing copper traces across the board. */
function Traces({ mat }: { mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const segments = useMemo(() => {
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    return Array.from({ length: 90 }, () => {
      const horizontal = rnd() > 0.5
      const len = 0.2 + rnd() * 1.1
      return { x: -1.65 + rnd() * 3.3, y: -2.05 + rnd() * 4.1, w: horizontal ? len : 0.016, h: horizontal ? 0.016 : len }
    })
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    segments.forEach((s, i) => {
      const x = clamp(s.x, -1.75 + s.w / 2, 1.75 - s.w / 2)
      const y = clamp(s.y, -2.15 + s.h / 2, 2.15 - s.h / 2)
      m.compose(new THREE.Vector3(x, y, 0.042), new THREE.Quaternion(), new THREE.Vector3(s.w, s.h, 0.004))
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [segments])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, segments.length]} material={mat}>
      <boxGeometry />
    </instancedMesh>
  )
}

/** Electrolytic capacitors: metal cans with a glowing top. */
function Capacitors({ spots, mats }: { spots: [number, number][]; mats: Mats }) {
  const body = useRef<THREE.InstancedMesh>(null!)
  const top = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)
    const one = new THREE.Vector3(1, 1, 1)
    spots.forEach(([x, y], i) => {
      m.compose(new THREE.Vector3(x, y, 0.12), q, one)
      body.current.setMatrixAt(i, m)
      m.compose(new THREE.Vector3(x, y, 0.205), q, one)
      top.current.setMatrixAt(i, m)
    })
    body.current.instanceMatrix.needsUpdate = true
    top.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <>
      <instancedMesh ref={body} args={[undefined, undefined, spots.length]} material={mats.metal}>
        <cylinderGeometry args={[0.055, 0.055, 0.16, 16]} />
      </instancedMesh>
      <instancedMesh ref={top} args={[undefined, undefined, spots.length]} material={mats.glowMat}>
        <cylinderGeometry args={[0.05, 0.05, 0.012, 16]} />
      </instancedMesh>
    </>
  )
}

/** A fan whose axis is local Y. */
function Fan({
  mats,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  radius = 0.43,
  speed = 1,
}: {
  mats: Mats
  position?: [number, number, number]
  rotation?: [number, number, number]
  radius?: number
  speed?: number
}) {
  const rotor = useRef<THREE.Group>(null!)
  const reduced = useMemo(prefersReducedMotion, [])
  useFrame((_, dt) => {
    if (!reduced) rotor.current.rotation.y += dt * 6 * speed
  })
  const r = radius
  return (
    <group position={position} rotation={rotation}>
      <mesh material={mats.darkMetal} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r, 0.025, 12, 48]} />
      </mesh>
      <mesh material={mats.glowMat} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.012, 0]}>
        <torusGeometry args={[r - 0.03, 0.006, 8, 48]} />
      </mesh>
      <group ref={rotor}>
        <mesh material={mats.plastic}>
          <cylinderGeometry args={[r * 0.28, r * 0.28, 0.05, 24]} />
        </mesh>
        <mesh material={mats.glowMat} position={[0, -0.03, 0]}>
          <cylinderGeometry args={[r * 0.12, r * 0.12, 0.01, 24]} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2
          return (
            <mesh
              key={i}
              material={mats.plastic}
              position={[Math.sin(a) * r * 0.6, 0, Math.cos(a) * r * 0.6]}
              rotation={[0, a, 0.45]}
            >
              <boxGeometry args={[r * 0.3, 0.012, r * 0.6]} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

/* -------------------------------------------------------- static board parts */

function Board({ mats }: { mats: Mats }) {
  const data = useMemo(() => {
    const capSpots: [number, number][] = [
      ...Array.from({ length: 6 }, (_, i): [number, number] => [0.48, 0.45 + i * 0.16]),
      ...Array.from({ length: 5 }, (_, i): [number, number] => [0.35 + i * 0.16, -1.58]),
      ...Array.from({ length: 4 }, (_, i): [number, number] => [-1.45, -0.55 - i * 0.16]),
    ]
    return {
      capSpots,
      chokesTop: range(8, (i) => [-0.85 + i * 0.165, 1.62, 0.1] as [number, number, number]),
      chokesLeft: range(5, (i) => [-0.9, 0.5 + i * 0.2, 0.1] as [number, number, number]),
      vrmFinsTop: range(15, (i) => [-0.95 + i * 0.1, 1.88, 0.36] as [number, number, number]),
      vrmFinsLeft: range(11, (i) => [-1.12, 0.45 + i * 0.1, 0.36] as [number, number, number]),
      headerPins: [
        ...range(9, (i) => [-0.2 + i * 0.07, -2.08, 0.1] as [number, number, number]),
        ...range(9, (i) => [-0.2 + i * 0.07, -2.0, 0.1] as [number, number, number]),
      ],
      smd: range(26, (i) => [-1.5 + (i % 13) * 0.11, i < 13 ? -2.15 : 2.15, 0.05] as [number, number, number]),
    }
  }, [])

  return (
    <group>
      <RoundedBox args={[3.6, 4.4, 0.08]} radius={0.035} smoothness={4} material={mats.pcb} />
      <Traces mat={mats.traceMat} />
      <Capacitors spots={data.capSpots} mats={mats} />

      {/* mounting holes */}
      {(
        [
          [-1.6, 2.0],
          [1.6, 2.0],
          [-1.6, -2.0],
          [1.6, -2.0],
          [0.45, 2.0],
          [0.45, -0.1],
        ] as [number, number][]
      ).map(([x, y]) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.045]} material={mats.gold}>
          <ringGeometry args={[0.045, 0.08, 24]} />
        </mesh>
      ))}

      {/* CPU socket */}
      <mesh position={[-0.25, 0.95, 0.07]} material={mats.darkMetal}>
        <boxGeometry args={[1.15, 1.15, 0.06]} />
      </mesh>
      <mesh position={[-0.25, 0.95, 0.101]} material={mats.gold}>
        <boxGeometry args={[0.96, 0.96, 0.004]} />
      </mesh>
      {/* socket retention lever */}
      <mesh position={[0.36, 0.95, 0.09]} material={mats.brushed}>
        <boxGeometry args={[0.025, 1.1, 0.025]} />
      </mesh>

      {/* power stage: chokes + finned VRM heatsinks */}
      <Boxes items={data.chokesTop} size={[0.13, 0.13, 0.12]} material={mats.greyPlastic} />
      <Boxes items={data.chokesLeft} size={[0.13, 0.15, 0.12]} material={mats.greyPlastic} />
      <mesh position={[-0.25, 1.88, 0.17]} material={mats.darkMetal}>
        <boxGeometry args={[1.5, 0.32, 0.26]} />
      </mesh>
      <Boxes items={data.vrmFinsTop} size={[0.035, 0.32, 0.12]} material={mats.darkMetal} />
      <mesh position={[-0.25, 2.045, 0.17]} material={mats.glowMat}>
        <boxGeometry args={[1.5, 0.012, 0.2]} />
      </mesh>
      <mesh position={[-1.12, 0.95, 0.17]} material={mats.darkMetal}>
        <boxGeometry args={[0.32, 1.15, 0.26]} />
      </mesh>
      <Boxes items={data.vrmFinsLeft} size={[0.32, 0.035, 0.12]} material={mats.darkMetal} />

      {/* 8-pin CPU power */}
      <mesh position={[-1.45, 2.02, 0.15]} material={mats.plastic}>
        <boxGeometry args={[0.36, 0.16, 0.22]} />
      </mesh>

      {/* RAM slots with latches */}
      {[0.75, 0.95, 1.15, 1.35].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.75, 0.08]} material={mats.plastic}>
            <boxGeometry args={[0.11, 2.35, 0.09]} />
          </mesh>
          <mesh position={[x, 1.96, 0.16]} material={mats.greyPlastic}>
            <boxGeometry args={[0.1, 0.07, 0.2]} />
          </mesh>
          <mesh position={[x, -0.46, 0.16]} material={mats.greyPlastic}>
            <boxGeometry args={[0.1, 0.07, 0.2]} />
          </mesh>
        </group>
      ))}

      {/* 24-pin power connector */}
      <mesh position={[1.68, 0.75, 0.15]} material={mats.plastic}>
        <boxGeometry args={[0.15, 0.95, 0.22]} />
      </mesh>
      <Boxes items={range(12, (i) => [1.68, 0.36 + i * 0.072, 0.265])} size={[0.06, 0.05, 0.01]} material={mats.greyPlastic} />

      {/* PCIe slots (x16, x1, x16) */}
      {[-0.85, -1.75].map((y) => (
        <group key={y}>
          <mesh position={[-0.3, y, 0.09]} material={mats.plastic}>
            <boxGeometry args={[2.0, 0.1, 0.1]} />
          </mesh>
          <mesh position={[-1.32, y, 0.09]} material={mats.brushed}>
            <boxGeometry args={[0.04, 0.13, 0.11]} />
          </mesh>
        </group>
      ))}
      <mesh position={[-0.95, -1.3, 0.09]} material={mats.plastic}>
        <boxGeometry args={[0.5, 0.09, 0.1]} />
      </mesh>

      {/* M.2 slot connector and standoff */}
      <mesh position={[-0.9, -0.3, 0.07]} material={mats.plastic}>
        <boxGeometry args={[0.08, 0.28, 0.06]} />
      </mesh>
      <mesh position={[0.25, -0.3, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
        <cylinderGeometry args={[0.035, 0.035, 0.06, 12]} />
      </mesh>

      {/* SATA ports */}
      <Boxes items={range(4, (i) => [1.68, -1.1 - i * 0.2, 0.12])} size={[0.14, 0.14, 0.16]} material={mats.plastic} />
      <Boxes items={range(4, (i) => [1.62, -1.1 - i * 0.2, 0.13])} size={[0.04, 0.09, 0.06]} material={mats.glowMat} />

      {/* audio codec under a shield, and the front-panel header pins */}
      <mesh position={[-1.35, -1.55, 0.06]} material={mats.brushed}>
        <boxGeometry args={[0.38, 0.38, 0.03]} />
      </mesh>
      <mesh position={[-1.35, -1.55, 0.078]} material={mats.glowMat}>
        <boxGeometry args={[0.2, 0.01, 0.004]} />
      </mesh>
      <Boxes items={data.headerPins} size={[0.025, 0.025, 0.12]} material={mats.gold} />
      <Boxes items={data.smd} size={[0.06, 0.035, 0.02]} material={mats.chip} />

      {/* CMOS battery */}
      <mesh position={[1.2, -1.05, 0.06]} rotation={[Math.PI / 2, 0, 0]} material={mats.metal}>
        <cylinderGeometry args={[0.17, 0.17, 0.04, 32]} />
      </mesh>
    </group>
  )
}

/** 24-pin cable from the power supply to the board; fades in with the PSU. */
function PowerCable({ mats }: { mats: Mats }) {
  const curves = useMemo(
    () =>
      [-0.06, 0, 0.06].map(
        (d) =>
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.95 + d, -2.62, 1.0),
            new THREE.Vector3(1.75 + d, -2.3, 1.25),
            new THREE.Vector3(2.15 + d, -0.9, 1.0),
            new THREE.Vector3(2.05 + d, 0.6, 0.55),
            new THREE.Vector3(1.78, 0.75 + d * 3, 0.27),
          ]),
      ),
    [],
  )
  useFrame(() => {
    const o = smooth(clamp(live.focus.psu * 1.4 - 0.3, 0, 1))
    mats.cable.opacity = o
    mats.cableGlow.opacity = o
    mats.cable.visible = o > 0.01
    mats.cableGlow.visible = o > 0.01
  })
  return (
    <group>
      {curves.map((c, i) => (
        <mesh key={i} material={i === 1 ? mats.cableGlow : mats.cable}>
          <tubeGeometry args={[c, 64, i === 1 ? 0.025 : 0.045, 8, false]} />
        </mesh>
      ))}
    </group>
  )
}

/* -------------------------------------------------------------------- model */

export function PCModel() {
  const mats = useMaterials()
  const root = useRef<THREE.Group>(null!)
  const { size } = useThree()
  const reduced = useMemo(prefersReducedMotion, [])
  const spinAngle = useRef(0)

  const coolerFins = useMemo(() => range(16, (i) => [-0.45 + i * 0.06, 0, 0.02] as [number, number, number]), [])

  useFrame((state, dt) => {
    const mobile = size.width < 768
    const t = state.clock.elapsedTime
    const g = root.current

    live.explode = damp(live.explode, rig.explode, 4, dt)
    live.glow = damp(live.glow, rig.glow, 4, dt)
    live.focus.cpu = damp(live.focus.cpu, rig.fCpu, 4, dt)
    live.focus.ram = damp(live.focus.ram, rig.fRam, 4, dt)
    live.focus.ssd = damp(live.focus.ssd, rig.fSsd, 4, dt)
    live.focus.gpu = damp(live.focus.gpu, rig.fGpu, 4, dt)
    live.focus.psu = damp(live.focus.psu, rig.fPsu, 4, dt)

    // continuous spin; unwinds to the nearest full turn when leaving
    if (rig.spin > 0.5 && !reduced) {
      spinAngle.current = (spinAngle.current + dt * 0.4) % (Math.PI * 2)
    } else {
      const target = spinAngle.current > Math.PI ? Math.PI * 2 : 0
      spinAngle.current = damp(spinAngle.current, target, 3, dt)
      if (Math.abs(spinAngle.current - target) < 0.001) spinAngle.current = 0
    }

    const float = reduced ? 0 : Math.sin(t * 1.1) * 0.08 * (1 - live.explode * 0.6)
    const tiltX = reduced ? 0 : pointer.y * 0.12
    const tiltY = reduced ? 0 : pointer.x * 0.2

    const xMul = mobile ? 0 : 1
    const sMul = mobile ? 0.68 : 1

    g.position.x = damp(g.position.x, rig.x * xMul, 3.5, dt)
    g.position.y = damp(g.position.y, rig.y + float, 3.5, dt)
    g.rotation.x = damp(g.rotation.x, rig.rotX - tiltX, 3.5, dt)
    g.rotation.y = damp(g.rotation.y, rig.rotY + tiltY + spinAngle.current, 3.5, dt)
    g.scale.setScalar(damp(g.scale.x, rig.scale * sMul, 3.5, dt))

    // CPU highlight: soft breathing glow
    const pulse = 0.6 + Math.sin(t * 3) * 0.4
    mats.cpuGlow.emissiveIntensity = live.glow * 3 * pulse
    mats.cpuGlow.opacity = live.glow * 0.9

    const cam = state.camera
    cam.position.x = damp(cam.position.x, rig.camX, 3, dt)
    cam.position.y = damp(cam.position.y, rig.camY, 3, dt)
    cam.position.z = damp(cam.position.z, rig.camZ * (mobile ? 1.25 : 1), 3, dt)
    cam.lookAt(0, rig.lookY, 0)
  })

  return (
    <group ref={root}>
      <Board mats={mats} />
      <PowerCable mats={mats} />

      {/* CPU */}
      <Part position={[-0.25, 0.95, 0.13]} offset={[0, 0.35, 1.9]} focus="cpu" label={partLabels.cpu} labelAt={[0, 0.62, 0.1]}>
        <mesh material={mats.substrate}>
          <boxGeometry args={[0.95, 0.95, 0.04]} />
        </mesh>
        <Boxes items={range(10, (i) => [-0.4 + i * 0.09, -0.43, 0.022])} size={[0.04, 0.03, 0.006]} material={mats.gold} />
        <RoundedBox args={[0.74, 0.74, 0.07]} radius={0.02} position={[0, 0, 0.05]} material={mats.metal} />
        <mesh position={[0, 0, 0.087]} material={mats.cpuGlow}>
          <boxGeometry args={[0.78, 0.78, 0.004]} />
        </mesh>
      </Part>

      {/* CPU cooler: finned heatsink, copper base and a fan */}
      <Part position={[-0.25, 0.95, 0.42]} offset={[1.0, 1.25, 2.4]} focus="cpu" label={partLabels.cooler} labelAt={[0, 0.7, 0.4]}>
        <mesh position={[0, 0, -0.17]} material={mats.copper}>
          <boxGeometry args={[0.72, 0.72, 0.04]} />
        </mesh>
        <Boxes items={coolerFins} size={[0.025, 1.0, 0.3]} material={mats.brushed} />
        {[-0.2, 0, 0.2].map((x) => (
          <mesh key={x} position={[x, 0, -0.05]} rotation={[Math.PI / 2, 0, 0]} material={mats.copper}>
            <cylinderGeometry args={[0.035, 0.035, 1.08, 12]} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.18]} material={mats.plastic}>
          <boxGeometry args={[1.02, 1.02, 0.04]} />
        </mesh>
        <Fan mats={mats} position={[0, 0, 0.23]} rotation={[Math.PI / 2, 0, 0]} radius={0.44} speed={1.3} />
      </Part>

      {/* RAM sticks: heatspreader, chips under it, light bar on top, gold contacts */}
      {[0.75, 0.95, 1.15, 1.35].map((x, i) => (
        <Part
          key={x}
          position={[x, 0.75, 0.36]}
          offset={[0.25 + i * 0.16, 0.1, 1.05 + i * 0.12]}
          focus="ram"
          label={i === 0 ? partLabels.ram : undefined}
          labelAt={[0.2, 1.35, 0.3]}
        >
          <mesh material={mats.shroud}>
            <boxGeometry args={[0.07, 2.2, 0.5]} />
          </mesh>
          <Boxes items={range(8, (j) => [0.04, -0.92 + j * 0.26, -0.05])} size={[0.012, 0.2, 0.18]} material={mats.chip} />
          <mesh position={[-0.038, 0, 0.02]} material={mats.brushed}>
            <boxGeometry args={[0.004, 1.6, 0.22]} />
          </mesh>
          <mesh position={[0, 0, 0.26]} material={mats.glowMat}>
            <boxGeometry args={[0.075, 2.1, 0.03]} />
          </mesh>
          <mesh position={[0, 0, -0.27]} material={mats.gold}>
            <boxGeometry args={[0.05, 2.1, 0.04]} />
          </mesh>
        </Part>
      ))}

      {/* M.2 SSD */}
      <Part position={[-0.35, -0.3, 0.065]} offset={[-0.95, 0.15, 1.35]} focus="ssd" label={partLabels.ssd} labelAt={[0, 0.3, 0.1]}>
        <mesh material={mats.plastic}>
          <boxGeometry args={[1.05, 0.24, 0.025]} />
        </mesh>
        {[-0.28, 0.05, 0.36].map((x) => (
          <mesh key={x} position={[x, 0, 0.022]} material={mats.chip}>
            <boxGeometry args={[0.26, 0.18, 0.02]} />
          </mesh>
        ))}
        <mesh position={[0.05, 0, 0.034]} material={mats.glowMat}>
          <boxGeometry args={[0.2, 0.012, 0.004]} />
        </mesh>
        <mesh position={[-0.5, 0, 0.002]} material={mats.gold}>
          <boxGeometry args={[0.06, 0.2, 0.028]} />
        </mesh>
      </Part>

      {/* Chipset heatsink */}
      <Part position={[0.95, -1.95, 0.15]} offset={[0.7, -0.35, 0.95]} label={partLabels.chipset} labelAt={[0, 0.5, 0.1]}>
        <RoundedBox args={[0.72, 0.72, 0.2]} radius={0.04} material={mats.darkMetal} />
        <Boxes items={range(6, (i) => [-0.25 + i * 0.1, 0, 0.12])} size={[0.03, 0.6, 0.05]} material={mats.darkMetal} />
        <mesh position={[0, 0.31, 0.102]} material={mats.glowMat}>
          <boxGeometry args={[0.5, 0.012, 0.004]} />
        </mesh>
      </Part>

      {/* I/O shield & ports: USB, network, audio */}
      <Part position={[-1.55, 1.25, 0.33]} offset={[-1.1, 0.25, 0.6]} label={partLabels.io} labelAt={[0, 0.95, 0.1]}>
        <mesh material={mats.brushed}>
          <boxGeometry args={[0.42, 1.55, 0.56]} />
        </mesh>
        <Boxes items={range(4, (i) => [-0.22, 0.55 - i * 0.2, 0.1])} size={[0.04, 0.12, 0.26]} material={mats.plastic} />
        <Boxes items={range(4, (i) => [-0.23, 0.55 - i * 0.2, 0.1])} size={[0.03, 0.05, 0.2]} material={mats.glowMat} />
        <mesh position={[-0.22, -0.3, 0]} material={mats.plastic}>
          <boxGeometry args={[0.04, 0.22, 0.24]} />
        </mesh>
        {[-0.12, 0, 0.12].map((z) => (
          <mesh key={z} position={[-0.23, -0.6, z]} rotation={[0, 0, Math.PI / 2]} material={mats.gold}>
            <cylinderGeometry args={[0.04, 0.04, 0.03, 16]} />
          </mesh>
        ))}
      </Part>

      {/* GPU: when it moves out, it turns so the fans face the viewer */}
      <Part
        position={[-0.2, -1.12, 0.62]}
        offset={[0.25, -0.75, 2.4]}
        focus="gpu"
        label={partLabels.gpu}
        labelAt={[0, 0.2, 0.75]}
        onAmount={(gr, k) => {
          gr.rotation.x = (-Math.PI / 2) * k
        }}
      >
        <RoundedBox args={[3.0, 0.42, 1.1]} radius={0.05} material={mats.shroud} />
        {/* backplate with vents */}
        <mesh position={[0, 0.215, 0]} material={mats.darkMetal}>
          <boxGeometry args={[2.95, 0.02, 1.05]} />
        </mesh>
        <Boxes items={range(10, (i) => [0.2 + i * 0.11, 0.228, 0])} size={[0.05, 0.006, 0.6]} material={mats.plastic} />
        {/* light bar */}
        <mesh position={[0, -0.05, 0.555]} material={mats.glowMat}>
          <boxGeometry args={[2.6, 0.03, 0.01]} />
        </mesh>
        {/* heatpipes poking out of the end */}
        {[-0.3, 0, 0.3].map((z) => (
          <mesh key={z} position={[1.52, 0, z]} rotation={[0, 0, Math.PI / 2]} material={mats.copper}>
            <cylinderGeometry args={[0.045, 0.045, 0.12, 12]} />
          </mesh>
        ))}
        {/* 8-pin power socket on the top edge */}
        <mesh position={[1.0, 0, 0.58]} material={mats.plastic}>
          <boxGeometry args={[0.32, 0.18, 0.08]} />
        </mesh>
        {/* bracket with display outputs */}
        <mesh position={[-1.55, 0, 0]} material={mats.brushed}>
          <boxGeometry args={[0.05, 0.5, 1.2]} />
        </mesh>
        <Boxes items={range(3, (i) => [-1.58, 0.02, -0.35 + i * 0.3])} size={[0.03, 0.1, 0.2]} material={mats.plastic} />
        {/* PCIe edge connector */}
        <mesh position={[0, 0, -0.58]} material={mats.gold}>
          <boxGeometry args={[1.6, 0.06, 0.06]} />
        </mesh>
        <Fan mats={mats} position={[-0.7, -0.215, 0]} />
        <Fan mats={mats} position={[0.7, -0.215, 0]} speed={1.15} />
      </Part>

      {/* Power supply: hidden until the PSU slide, then grows in under the board */}
      <Part position={[0.3, -3.25, 0.85]} offset={[0, 0, 0]} focus="psu" appear label={partLabels.psu} labelAt={[0, 0.75, 0.9]}>
        <RoundedBox args={[1.9, 1.1, 1.7]} radius={0.06} material={mats.darkMetal} />
        <mesh position={[0, 0, 0.86]} material={mats.plastic}>
          <boxGeometry args={[1.84, 1.04, 0.02]} />
        </mesh>
        <Fan mats={mats} position={[0, 0, 0.9]} rotation={[Math.PI / 2, 0, 0]} radius={0.45} speed={0.8} />
        <mesh position={[0, 0.556, 0]} material={mats.glowMat}>
          <boxGeometry args={[1.7, 0.01, 0.02]} />
        </mesh>
        {/* mains socket and switch on the back */}
        <mesh position={[-0.95, 0.2, -0.3]} material={mats.plastic}>
          <boxGeometry args={[0.04, 0.3, 0.4]} />
        </mesh>
        <mesh position={[-0.96, -0.2, -0.3]} material={mats.glowMat}>
          <boxGeometry args={[0.03, 0.12, 0.06]} />
        </mesh>
      </Part>
    </group>
  )
}
