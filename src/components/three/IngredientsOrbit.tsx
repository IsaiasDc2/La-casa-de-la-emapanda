import { useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { Float } from '@react-three/drei'

function Meat() {
  return (
    <group>
      {[['#7a2e22', [-0.22, 0, 0], 0.34], ['#8a3a26', [0.24, 0.08, 0.08], 0.3], ['#652618', [0.02, -0.12, -0.16], 0.27]].map(([color, pos, s], i) => (
        <mesh key={i} position={pos as [number, number, number]} scale={s as number} rotation={[i * 1.3, i * 2.1, 0.6]} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={color as string} roughness={0.65} flatShading />
        </mesh>
      ))}
    </group>
  )
}

function Onion() {
  return (
    <group>
      <mesh scale={[0.42, 0.36, 0.42]} castShadow>
        <sphereGeometry args={[1, 18, 14]} />
        <meshStandardMaterial color="#f3e6d0" roughness={0.55} />
      </mesh>
      {[0.3, 0.05, -0.2].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.4 - Math.abs(y) * 0.35, 0.018, 8, 28]} />
          <meshStandardMaterial color="#ddc096" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 0.42, 0]} rotation={[0.3, 0, 0.2]}>
        <coneGeometry args={[0.07, 0.26, 8]} />
        <meshStandardMaterial color="#7a8a4a" roughness={0.8} />
      </mesh>
    </group>
  )
}

function Morrón() {
  return (
    <group>
      {[[-0.14, 0, 0], [0.14, 0, 0], [0, 0, 0.14]].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} scale={[0.26, 0.38, 0.26]} castShadow>
          <sphereGeometry args={[1, 14, 12]} />
          <meshStandardMaterial color="#c22f1d" roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 0.42, 0]} rotation={[0, 0, -0.35]}>
        <cylinderGeometry args={[0.05, 0.07, 0.22, 8]} />
        <meshStandardMaterial color="#4a6b2f" roughness={0.7} />
      </mesh>
    </group>
  )
}

function Egg() {
  return (
    <group>
      <mesh scale={[0.38, 0.17, 0.38]} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color="#fff6e8" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.1, 0]} scale={[0.17, 0.1, 0.17]} castShadow>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#f59a23" roughness={0.4} />
      </mesh>
    </group>
  )
}

function Olives() {
  return (
    <group>
      {[[-0.22, 0, 0.05, '#55682e'], [0.16, 0.06, -0.1, '#3d4a22'], [0.02, -0.08, 0.24, '#6b7f3a']].map(([x, y, z, color], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]} castShadow>
          <sphereGeometry args={[0.19, 14, 12]} />
          <meshStandardMaterial color={color as string} roughness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

function Spices() {
  return (
    <group>
      <mesh position={[0, 0.05, 0]} castShadow>
        <coneGeometry args={[0.44, 0.42, 20]} />
        <meshStandardMaterial color="#b34a1f" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0.3, -0.12, 0.2]}>
        <coneGeometry args={[0.2, 0.2, 14]} />
        <meshStandardMaterial color="#8a5a20" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[-0.32, -0.12, -0.12]}>
        <sphereGeometry args={[0.13, 10, 8]} />
        <meshStandardMaterial color="#5d4a26" roughness={0.9} />
      </mesh>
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
      {ITEMS.map((item, i) => (
        <group key={item.label} position={placements[i].pos}>
          <Float speed={1.6 + i * 0.17} rotationIntensity={0.35} floatIntensity={0.55}>
            <group rotation={[0, i * 1.1, 0]} scale={0.88}>
              {item.node}
            </group>
          </Float>
        </group>
      ))}
    </group>
  )
}
