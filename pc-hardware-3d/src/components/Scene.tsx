import { Component, Suspense, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, Sparkles } from '@react-three/drei'
import { PCModel } from './PCModel'

/** If the HDRI can't be fetched (offline, blocked CDN), fall back to a procedural studio. */
class EnvBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function StudioFallback() {
  return (
    <Environment resolution={256}>
      <Lightformer form="rect" intensity={3} position={[0, 5, -6]} scale={[10, 3, 1]} />
      <Lightformer form="rect" intensity={2} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} />
      <Lightformer form="ring" color="#8b5cf6" intensity={6} position={[5, 2, 3]} scale={3} />
    </Environment>
  )
}

export function Scene({ onReady }: { onReady: () => void }) {
  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0.4, 11.5], fov: 35, near: 0.1, far: 100 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#09090b')
          requestAnimationFrame(() => onReady())
        }}
      >
        <fog attach="fog" args={['#09090b', 14, 26]} />
        <ambientLight intensity={0.15} />
        {/* key light */}
        <directionalLight position={[4, 6, 5]} intensity={1.4} />
        {/* dramatic purple rim lights from behind */}
        <pointLight position={[-4, 2.5, -3]} intensity={60} color="#8b5cf6" />
        <pointLight position={[4, -2, -3]} intensity={35} color="#a78bfa" />
        <spotLight position={[0, 6, -6]} angle={0.5} penumbra={1} intensity={80} color="#ffffff" />

        <Suspense fallback={null}>
          <EnvBoundary fallback={<StudioFallback />}>
            <Environment preset="city" environmentIntensity={0.55} />
          </EnvBoundary>
        </Suspense>

        <PCModel />

        <Sparkles count={90} scale={[12, 8, 8]} size={2.2} speed={0.25} opacity={0.55} color="#a78bfa" />
        <ContactShadows position={[0, -3.1, 0]} opacity={0.55} scale={14} blur={2.6} far={6} color="#000000" />
      </Canvas>
    </div>
  )
}
