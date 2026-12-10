import { useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { crustTexture } from './textures'

function Float({ children, speed = 1 }: { children: ReactNode; speed?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(state => {
    const g = ref.current
    if (!g) return
    const t = state.clock.elapsedTime
    g.position.y = Math.sin(t * speed) * 0.08
    g.rotation.y = Math.sin(t * speed * 0.6) * 0.1
  })
  return <group ref={ref}>{children}</group>
}

function Meat() {
  return (
    <group>
      {[
        ['#7a3020', [-0.24, 0.02, 0], 0.34, 0.6],
        ['#8a4026', [0.26, 0.1, 0.08], 0.3, 1.2],
        ['#652a1a', [0.02, -0.1, -0.18], 0.28, 2.1],
        ['#96502e', [-0.08, 0.16, 0.16], 0.22, 0.3],
        ['#7d3a24', [0.18, -0.18, -0.06], 0.2, 2.8],
      ].map(([color, pos, s, r], i) => (
        <mesh key={i} position={pos as [number, number, number]} scale={[s as number, (s as number) * 0.72, (s as number) * 0.85]} rotation={[i * 1.3, r as number, 0.6]} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={color as string} roughness={0.48} envMapIntensity={0.45} flatShading />
        </mesh>
      ))}
      <mesh position={[0, -0.16, 0.05]} scale={[0.55, 0.3, 0.5]} castShadow>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#6e2b1c" roughness={0.42} envMapIntensity={0.4} />
      </mesh>
    </group>
  )
}

function Onion() {
  return (
    <group>
      <mesh scale={[0.44, 0.38, 0.44]} castShadow>
        <sphereGeometry args={[1, 22, 16]} />
        <meshStandardMaterial color="#f7ecd4" roughness={0.38} envMapIntensity={0.5} />
      </mesh>
      {[
        { y: 0.26, r: 0.36 },
        { y: 0.12, r: 0.425 },
        { y: -0.02, r: 0.44 },
        { y: -0.16, r: 0.415 },
        { y: -0.28, r: 0.34 },
      ].map((ring, i) => (
        <mesh key={i} position={[0, ring.y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[ring.r, 0.016, 8, 36]} />
          <meshStandardMaterial color="#d9bd8a" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.44, 0]} rotation={[0.15, 0, -0.12]}>
        <coneGeometry args={[0.08, 0.3, 8]} />
        <meshStandardMaterial color="#8a9a52" roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.38, 0]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshStandardMaterial color="#c9a86f" roughness={0.85} />
      </mesh>
    </group>
  )
}

function Morrón() {
  const lobes = [
    { pos: [-0.16, 0, 0] as [number, number, number], s: [0.28, 0.4, 0.28] as [number, number, number] },
    { pos: [0.16, 0, 0] as [number, number, number], s: [0.28, 0.4, 0.28] as [number, number, number] },
    { pos: [0, 0.02, 0.15] as [number, number, number], s: [0.27, 0.39, 0.27] as [number, number, number] },
    { pos: [0, -0.02, -0.15] as [number, number, number], s: [0.26, 0.38, 0.26] as [number, number, number] },
  ]
  return (
    <group>
      {lobes.map((l, i) => (
        <mesh key={i} position={l.pos} scale={l.s} castShadow>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color="#c22f1d" roughness={0.22} envMapIntensity={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.42, 0]} rotation={[0, 0, -0.3]} castShadow>
        <cylinderGeometry args={[0.055, 0.075, 0.24, 10]} />
        <meshStandardMaterial color="#4a6b2f" roughness={0.6} envMapIntensity={0.5} />
      </mesh>
      <mesh position={[0, 0.32, 0]} scale={[0.3, 0.1, 0.3]}>
        <cylinderGeometry args={[1, 1.25, 1, 14]} />
        <meshStandardMaterial color="#3f5d28" roughness={0.65} />
      </mesh>
    </group>
  )
}

function Egg() {
  return (
    <group>
      <mesh scale={[0.42, 0.14, 0.42]} castShadow>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#fff6e8" roughness={0.32} envMapIntensity={0.6} />
      </mesh>
      <mesh position={[0, 0.1, 0]} scale={[0.19, 0.11, 0.19]} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color="#f59a23" roughness={0.28} envMapIntensity={0.7} />
      </mesh>
      <mesh position={[0.05, 0.17, 0.03]} scale={[0.07, 0.03, 0.07]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#ffd28a" roughness={0.25} envMapIntensity={0.8} />
      </mesh>
    </group>
  )
}

function Olives() {
  const olives = [
    { pos: [-0.24, 0, 0.06] as [number, number, number], c: '#55682e' },
    { pos: [0.18, 0.07, -0.1] as [number, number, number], c: '#3d4a22' },
    { pos: [0.02, -0.09, 0.26] as [number, number, number], c: '#6b7f3a' },
  ]
  return (
    <group>
      {olives.map((o, i) => (
        <group key={i} position={o.pos}>
          <mesh castShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.2, 20]} />
            <meshStandardMaterial color={o.c} roughness={0.24} envMapIntensity={0.7} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.16, 0.17, 0.012, 20]} />
            <meshStandardMaterial color="#2e3c1a" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.21, 12]} />
            <meshStandardMaterial color="#c22f1d" roughness={0.35} envMapIntensity={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Spices() {
  return (
    <group>
      <mesh position={[0, 0.06, 0]} castShadow>
        <coneGeometry args={[0.46, 0.44, 24]} />
        <meshStandardMaterial color="#b34a1f" roughness={0.95} bumpMap={crustTexture()} bumpScale={2.2} flatShading />
      </mesh>
      <mesh position={[0.32, -0.13, 0.22]} castShadow>
        <coneGeometry args={[0.2, 0.2, 16]} />
        <meshStandardMaterial color="#8a5a20" roughness={0.95} bumpMap={crustTexture()} bumpScale={2} flatShading />
      </mesh>
      <mesh position={[-0.34, -0.13, -0.14]} castShadow>
        <coneGeometry args={[0.16, 0.16, 14]} />
        <meshStandardMaterial color="#3d2c1c" roughness={0.9} bumpMap={crustTexture()} bumpScale={2} flatShading />
      </mesh>
      {[[-0.1, 0.2, 0.22], [0.22, 0.08, -0.1], [0.05, -0.08, 0.3], [-0.28, -0.14, 0.08]].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} scale={0.045} castShadow>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#5d4a26" roughness={0.55} envMapIntensity={0.45} />
        </mesh>
      ))}
    </group>
  )
}

const ITEMS: { node: ReactNode; label: string }[] = [
  { node: <Meat />, label: 'Carne seleccionada' },
  { node: <Onion />, label: 'Cebolla fresca' },
  { node: <Morrón />, label: 'Morrón' },
  { node: <Spices />, label: 'Condimentos' },
  { node: <Egg />, label: 'Huevo' },
  { node: <Olives />, label: 'Aceitunas' },
]

/** Ingredientes flotando en órbita suave alrededor de la empanada. */
export function IngredientsOrbit({ groupRef }: { groupRef: React.RefObject<THREE.Group | null> }) {
  const placements = useMemo(
    () =>
      ITEMS.map((_, i) => {
        const a = (i / ITEMS.length) * Math.PI * 2
        return {
          pos: [Math.cos(a) * 2.35, 0.45 + Math.sin(i * 2.4) * 0.32, Math.sin(a) * 2.35] as [number, number, number],
        }
      }),
    [],
  )
  return (
    <group ref={groupRef} visible={false}>
      {ITEMS.map((item, i) => {
        // Cada ingrediente encara a la cámara (la órbita gira el grupo, el ítem compensa).
        const angle = (i / ITEMS.length) * Math.PI * 2
        return (
          <group key={item.label} position={placements[i].pos}>
            <Float speed={1.6 + i * 0.17}>
              <group rotation={[0, -angle + Math.PI / 2, 0]} scale={0.88}>
                {item.node}
              </group>
            </Float>
          </group>
        )
      })}
    </group>
  )
}
