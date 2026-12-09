import { useMemo, type RefObject } from 'react'
import * as THREE from 'three'
import { crustTexture } from './textures'

export const R = 1.5
const SX = 1.08 // la empanada es apenas más ancha que alta

function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const hash3 = (a: number, b: number, c: number, seed: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + seed * 19.3) * 43758.5453
  return s - Math.floor(s)
}

type ShellPoint = { x: number; y: number; topZ: number; botZ: number; puff: number }

function shellPoint(i: number, j: number, NR: number, NT: number, topAmp: number, botAmp: number, seed: number): ShellPoint {
  const rF = i / NR
  const th = (j / NT) * Math.PI
  const r = rF * R
  const x = Math.cos(th) * r * SX
  let y = Math.sin(th) * r
  y *= 1 - 0.1 * Math.pow(Math.abs(Math.cos(th)), 8) * rF // esquinas apenas redondeadas
  const dRaw = Math.min(Math.sin(th) * r, R - r) / R
  const puff = Math.pow(Math.sin(Math.min(1, dRaw / 0.42) * (Math.PI / 2)), 0.75)
  const wob = 1 + 0.045 * Math.sin(x * 5.3 + seed * 3.1) * Math.sin(y * 4.1 + seed) + 0.025 * Math.sin(x * 9.7 + y * 6.3)
  return {
    x,
    y,
    topZ: (0.06 + topAmp * (0.22 + 0.78 * puff)) * wob,
    botZ: -(0.04 + botAmp * (0.22 + 0.78 * puff)) * (2 - wob) * 0.9,
    puff,
  }
}

/**
 * Masa con volumen de almohada: superficie superior abultada, base más plana y borde fino
 * donde va el repulgue. Colores por vértice: el centro se dora claro y el borde más oscuro.
 */
function empanadaShellGeometry(topAmp: number, botAmp: number, seed = 1) {
  const NR = 16
  const NT = 40
  const positions: number[] = []
  const colors: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const pushVert = (p: ShellPoint, z: number, i: number, j: number, k: number) => {
    positions.push(p.x, p.y, z)
    const base = 0.8 + 0.28 * p.puff
    const shade = base * (0.95 + hash3(i, j, k, seed) * 0.09) * (k === 2 ? 0.8 : 1)
    colors.push(shade, shade * 0.99, shade * 0.96)
    uvs.push(p.x / R * 0.8 + 0.8, p.y / R * 0.75 + 0.05)
  }

  for (let i = 0; i <= NR; i++)
    for (let j = 0; j <= NT; j++) {
      const p = shellPoint(i, j, NR, NT, topAmp, botAmp, seed)
      pushVert(p, p.topZ, i, j, 1)
    }
  const topCount = (NR + 1) * (NT + 1)
  for (let i = 0; i <= NR; i++)
    for (let j = 0; j <= NT; j++) {
      const p = shellPoint(i, j, NR, NT, topAmp, botAmp, seed)
      pushVert(p, p.botZ, i, j, 2)
    }

  const T = (i: number, j: number) => i * (NT + 1) + j
  const B = (i: number, j: number) => topCount + i * (NT + 1) + j
  for (let i = 0; i < NR; i++)
    for (let j = 0; j < NT; j++) {
      indices.push(T(i, j), T(i + 1, j), T(i + 1, j + 1), T(i, j), T(i + 1, j + 1), T(i, j + 1))
      indices.push(B(i, j), B(i + 1, j + 1), B(i + 1, j), B(i, j), B(i, j + 1), B(i + 1, j + 1))
    }
  // Borde: recorre el contorno (diámetro + arco) uniendo cara superior e inferior.
  const loop: number[] = []
  for (let i = 0; i <= NR; i++) loop.push(T(i, 0))
  for (let j = 1; j <= NT; j++) loop.push(T(NR, j))
  for (let i = NR - 1; i >= 0; i--) loop.push(T(i, NT))
  for (let n = 0; n < loop.length; n++) {
    const t0 = loop[n]
    const t1 = loop[(n + 1) % loop.length]
    const b0 = t0 + topCount
    const b1 = t1 + topCount
    indices.push(t0, b0, b1, t0, b1, t1)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/** Punto del borde curvo (donde va el repulgue), siguiendo la misma silueta de la masa. */
function rimPoint(a: number, z: number) {
  const x = Math.cos(a) * R * SX * 0.995
  const y = Math.sin(a) * R * 0.995 * (1 - 0.1 * Math.pow(Math.abs(Math.cos(a)), 8))
  return new THREE.Vector3(x, y, z)
}

/** Repulgue trenzado: cordón continuo + cápsulas alternadas que simulan el pliegue a mano. */
function Braid({ z, color, scale = 1, lite = false }: { z: number; color: string; scale?: number; lite?: boolean }) {
  const cordGeo = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 24; i++) pts.push(rimPoint(Math.PI * 0.06 + (i / 24) * Math.PI * 0.88, z))
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, 0.055, 8, false)
  }, [z])
  const knots = useMemo(() => {
    const arr: { pos: THREE.Vector3; rotZ: number; twist: number }[] = []
    const n = 19
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 0.06 + (i / (n - 1)) * Math.PI * 0.88
      arr.push({ pos: rimPoint(a, z), rotZ: a, twist: i % 2 === 0 ? 0.62 : -0.62 })
    }
    return arr
  }, [z])
  return (
    <group scale={scale}>
      <mesh geometry={cordGeo} castShadow={!lite}>
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      {knots.map((k, i) => (
        <group key={i} position={k.pos} rotation={[0, 0, k.rotZ]}>
          <mesh rotation={[k.twist, 0, 0]} castShadow={!lite}>
            <capsuleGeometry args={[0.068, 0.15, 4, 10]} />
            <meshStandardMaterial color={color} roughness={0.78} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Crust({ color }: { color: string }) {
  return (
    <meshStandardMaterial
      color={color}
      map={crustTexture()}
      bumpMap={crustTexture()}
      bumpScale={0.9}
      vertexColors
      roughness={0.62}
    />
  )
}

type FillingChunk = { pos: [number, number, number]; rot: [number, number, number]; scale: number; color: string; kind: number }

/** Relleno visible: montículo jugoso de carne con cebolla, morrón, huevo y aceituna (según ingredientes reales). */
export function Filling({ seed = 11, flat = false, lite = false }: { seed?: number; flat?: boolean; lite?: boolean }) {
  const chunks = useMemo<FillingChunk[]>(() => {
    const rand = seeded(seed)
    const meat = ['#7d3620', '#8a4426', '#6e2b1c', '#96502e']
    const veg = ['#f0e2c4', '#c22f1d', '#4a6b2f', '#e8b64c', '#3d2c1c']
    const arr: FillingChunk[] = []
    for (let i = 0; i < 34; i++) {
      const a = rand() * Math.PI
      const rr = Math.sqrt(rand()) * (R - 0.42)
      arr.push({
        pos: [Math.cos(a) * rr * SX * 0.92, Math.sin(a) * rr * 0.92 + 0.1, 0.2 + rand() * 0.18],
        rot: [rand() * 3, rand() * 3, rand() * 3],
        scale: 0.1 + rand() * 0.12,
        color: rand() < 0.62 ? meat[Math.floor(rand() * meat.length)] : veg[Math.floor(rand() * veg.length)],
        kind: rand(),
      })
    }
    return arr
  }, [seed])
  return (
    <group>
      <mesh position={[0, 0.62, 0.16]} scale={flat ? [1.28, 0.66, 0.24] : [1.3, 0.7, 0.34]} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color="#65291a" roughness={0.48} />
      </mesh>
      {chunks.map((c, i) =>
        c.kind < 0.55 ? (
          <mesh key={i} position={c.pos} rotation={c.rot} scale={c.scale} castShadow={!lite}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={c.color} roughness={0.42} flatShading />
          </mesh>
        ) : (
          <mesh key={i} position={c.pos} rotation={c.rot} scale={[c.scale * 1.25, c.scale * 0.8, c.scale]} castShadow={!lite}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color={c.color} roughness={0.38} />
          </mesh>
        ),
      )}
    </group>
  )
}

export type EmpanadaTint = { name: string; shell: string; braid: string }

/** Empanada cerrada lista para bandeja: dorada al horno o más oscura frita. */
export function EmpanadaClosed({ tint, seed = 5, lite = false }: { tint: EmpanadaTint; seed?: number; lite?: boolean }) {
  const geo = useMemo(() => empanadaShellGeometry(0.34, 0.2, seed), [seed])
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <Crust color={tint.shell} />
      </mesh>
      <Braid z={0.1} color={tint.braid} lite={lite} />
      <Braid z={-0.05} color={tint.braid} scale={0.94} lite={lite} />
    </group>
  )
}

/**
 * Empanada de la escena de preparación: base fina + relleno + tapa que se dobla.
 * flapRef / fillingRef / braidWrapRef los anima el rig según el scroll.
 */
export function EmpanadaPrep({
  flapRef,
  fillingRef,
  braidWrapRef,
  tint,
  lite = false,
}: {
  flapRef: RefObject<THREE.Group | null>
  fillingRef: RefObject<THREE.Group | null>
  braidWrapRef: RefObject<THREE.Group | null>
  tint: EmpanadaTint
  lite?: boolean
}) {
  const baseGeo = useMemo(() => empanadaShellGeometry(0.1, 0.05, 3), [])
  const flapGeo = useMemo(() => empanadaShellGeometry(0.34, 0.2, 4), [])
  return (
    <group>
      {/* base fina (disco de masa) */}
      <mesh geometry={baseGeo} position={[0, 0, -0.02]} castShadow receiveShadow>
        <Crust color="#eec27f" />
      </mesh>
      {/* relleno sobre la masa */}
      <group ref={fillingRef}>
        <Filling seed={31} lite={lite} />
      </group>
      {/* tapa que se dobla sobre el relleno */}
      <group ref={flapRef}>
        <mesh geometry={flapGeo} position={[0, 0, 0.06]} castShadow receiveShadow>
          <Crust color={tint.shell} />
        </mesh>
        <group ref={braidWrapRef} position={[0, 0, 0.06]}>
          <Braid z={0.1} color={tint.braid} lite={lite} />
          <Braid z={-0.05} color={tint.braid} scale={0.94} lite={lite} />
        </group>
      </group>
    </group>
  )
}

/** Media empanada abierta para mostrar el relleno en primer plano. */
export function OpenEmpanada({ tint, lite = false }: { tint: EmpanadaTint; lite?: boolean }) {
  const baseGeo = useMemo(() => empanadaShellGeometry(0.1, 0.05, 6), [])
  const flapGeo = useMemo(() => empanadaShellGeometry(0.32, 0.18, 8), [])
  return (
    <group>
      <mesh geometry={baseGeo} position={[0, 0, -0.02]} castShadow receiveShadow>
        <Crust color="#eec27f" />
      </mesh>
      <Filling seed={47} flat lite={lite} />
      <group rotation={[-2.8, 0, 0]}>
        <mesh geometry={flapGeo} position={[0, 0, 0.05]} castShadow>
          <Crust color={tint.shell} />
        </mesh>
      </group>
    </group>
  )
}

export const TINTS: Record<'horno' | 'frita' | 'suave', EmpanadaTint> = {
  horno: { name: 'Al horno', shell: '#f2d5a0', braid: '#8a5a26' },
  frita: { name: 'Frita', shell: '#c98a4b', braid: '#6b3d14' },
  suave: { name: 'Dorada suave', shell: '#f7e3b8', braid: '#96682c' },
}
