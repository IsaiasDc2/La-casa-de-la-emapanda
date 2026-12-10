import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { glowTexture } from './textures'

/**
 * Nubes suaves que derivan sobre el cielo de la foto (sprites difuminados).
 * Con movimiento reducido no se montan. Alternan opacidad y velocidad por nube.
 */
export function Clouds({ mobile = false }: { mobile?: boolean }) {
  const group = useRef<THREE.Group>(null)
  const clouds = useMemo(() => {
    const defs = mobile
      ? [
          { x: -7, y: 6.4, z: -14, s: 11, v: 0.55, o: 0.18 },
          { x: 5, y: 7.6, z: -16, s: 13, v: 0.4, o: 0.15 },
          { x: 1, y: 5.6, z: -12, s: 9, v: 0.7, o: 0.2 },
        ]
      : [
          { x: -11, y: 7.2, z: -15, s: 15, v: 0.5, o: 0.16 },
          { x: 4, y: 8.4, z: -18, s: 18, v: 0.35, o: 0.13 },
          { x: 10, y: 6, z: -13, s: 13, v: 0.65, o: 0.18 },
          { x: -3, y: 9.6, z: -20, s: 20, v: 0.28, o: 0.11 },
          { x: 14, y: 8.8, z: -17, s: 14, v: 0.45, o: 0.15 },
        ]
    return defs
  }, [mobile])

  useFrame(state => {
    const g = group.current
    if (!g) return
    const t = state.clock.elapsedTime
    const range = 26
    g.children.forEach((child, i) => {
      const def = clouds[i]
      if (!def) return
      child.position.x = def.x + ((t * def.v + i * 7) % range) - range / 2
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
