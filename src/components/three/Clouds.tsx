import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { glowTexture } from './textures'

/**
 * Nubes suaves que derivan sobre el cielo de la foto (sprites difuminados).
 * Con movimiento reducido quedan quietas. Alternan opacidad y velocidad por nube.
 */
export function Clouds({ mobile = false }: { mobile?: boolean }) {
  const group = useRef<THREE.Group>(null)
  const clouds = useMemo(() => {
    const defs = mobile
      ? [
          { x: -7, y: 6.4, z: -14, s: 9, v: 0.22, o: 0.1 },
          { x: 5, y: 7.6, z: -16, s: 11, v: 0.16, o: 0.08 },
          { x: 1, y: 5.6, z: -12, s: 7, v: 0.3, o: 0.12 },
        ]
      : [
          { x: -11, y: 7.2, z: -15, s: 13, v: 0.2, o: 0.09 },
          { x: 4, y: 8.4, z: -18, s: 16, v: 0.14, o: 0.07 },
          { x: 10, y: 6, z: -13, s: 11, v: 0.26, o: 0.1 },
          { x: -3, y: 9.6, z: -20, s: 18, v: 0.11, o: 0.06 },
          { x: 14, y: 8.8, z: -17, s: 12, v: 0.18, o: 0.08 },
        ]
    return defs
  }, [mobile])

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const t = state.clock.elapsedTime
    g.children.forEach((child, i) => {
      const def = clouds[i]
      if (!def) return
      const range = 26
      child.position.x = def.x + ((t * def.v + i * 7) % range) - range / 2 + (delta ? 0 : 0)
      const mat = (child as THREE.Sprite).material as THREE.SpriteMaterial
      mat.opacity = def.o * (0.75 + 0.25 * Math.sin(t * 0.12 + i * 1.9))
    })
  })

  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <sprite key={i} position={[c.x, c.y, c.z]} scale={[c.s, c.s * 0.42, 1]}>
          <spriteMaterial map={glowTexture()} transparent opacity={c.o} depthWrite={false} color="#ffe3c4" fog={false} />
        </sprite>
      ))}
    </group>
  )
}
