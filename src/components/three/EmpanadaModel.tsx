import { useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { crustBump, crustRoughness, crustTexture, glowTexture } from './textures'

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
  // Silueta apenas irregular, como hecha a mano.
  const wobbleR = 1 + 0.018 * Math.sin(3 * th + seed * 1.7) + 0.012 * Math.sin(7 * th + seed * 0.9)
  const r = rF * R * wobbleR
  const x = Math.cos(th) * r * SX
  let y = Math.sin(th) * r
  y *= 1 - 0.1 * Math.pow(Math.abs(Math.cos(th)), 8) * rF // esquinas apenas redondeadas
  const dRaw = Math.min(Math.sin(th) * rF * R, R - rF * R) / R
  const puff = Math.pow(Math.sin(Math.min(1, dRaw / 0.42) * (Math.PI / 2)), 0.6)
  const wob = 1 + 0.07 * Math.sin(x * 5.3 + seed * 3.1) * Math.sin(y * 4.1 + seed) + 0.03 * Math.sin(x * 9.7 + y * 6.3)
  return {
    x,
    y,
    topZ: 0.06 + topAmp * puff * (0.85 + 0.15 * wob),
    botZ: -(0.04 + botAmp * puff * (2 - wob) * 0.8),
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
    const base = 0.88 + 0.18 * p.puff
    const shade = base * (0.95 + hash3(i, j, k, seed) * 0.09) * (k === 2 ? 0.82 : 1)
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
function rimPoint(a: number, z: number, radial = 1.0) {
  const x = Math.cos(a) * R * SX * radial
  const y = Math.sin(a) * R * radial * (1 - 0.1 * Math.pow(Math.abs(Math.cos(a)), 8))
  return new THREE.Vector3(x, y, z)
}

/**
 * Repulgue trenzado: cordón oscuro continuo bajo cápsulas alternadas en dos tonos,
 * como la trenza de masa que se hace a mano sobre el borde.
 */
function Braid({ z, color, scale = 1, lite = false, radial = 0.995 }: { z: number; color: string; scale?: number; lite?: boolean; radial?: number }) {
  const dark = useMemo(() => '#' + new THREE.Color(color).offsetHSL(0, 0.02, -0.1).getHexString(), [color])
  const light = useMemo(() => '#' + new THREE.Color(color).offsetHSL(0, -0.02, 0.07).getHexString(), [color])
  const cordGeo = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 24; i++) pts.push(rimPoint(Math.PI * 0.06 + (i / 24) * Math.PI * 0.88, z, radial))
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.05, 8, false)
  }, [z, radial])
  const knots = useMemo(() => {
    const arr: { pos: THREE.Vector3; rotZ: number; twist: number }[] = []
    const n = 27
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 0.06 + (i / (n - 1)) * Math.PI * 0.88
      arr.push({ pos: rimPoint(a, z, radial), rotZ: a, twist: i % 2 === 0 ? 0.45 : -0.45 })
    }
    return arr
  }, [z, radial])
  return (
    <group scale={scale}>
      <mesh geometry={cordGeo} castShadow={!lite}>
        <meshStandardMaterial color={dark} roughness={0.85} map={crustTexture()} bumpMap={crustBump()} bumpScale={0.9} roughnessMap={crustRoughness()} />
      </mesh>
      {knots.map((k, i) => (
        <group key={i} position={k.pos} rotation={[0, 0, k.rotZ]}>
          <mesh rotation={[k.twist, 0, 0]} castShadow={!lite}>
            <capsuleGeometry args={[0.062, 0.16, 4, 10]} />
            <meshStandardMaterial color={i % 2 === 0 ? light : color} roughness={0.78} map={crustTexture()} bumpMap={crustBump()} bumpScale={0.8} roughnessMap={crustRoughness()} />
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
      bumpMap={crustBump()}
      bumpScale={1.0}
      roughnessMap={crustRoughness()}
      vertexColors
      roughness={0.9}
      envMapIntensity={0.4}
    />
  )
}

const MEAT_COLORS = ['#6e3b22', '#7d4a2a', '#5d2f1c', '#8a5a34', '#75452a'].map(c => new THREE.Color(c))
const VEG_COLORS = [
  { c: new THREE.Color('#4a7a2e'), w: 0.45 }, // morrón verde
  { c: new THREE.Color('#e9dcbc'), w: 0.35 }, // cebolla
  { c: new THREE.Color('#b62a18'), w: 0.2 }, // morrón rojo
]

function pickWeighted(rand: () => number, items: { c: THREE.Color; w: number }[]) {
  let x = rand()
  for (const it of items) {
    if (x < it.w) return it.c
    x -= it.w
  }
  return items[items.length - 1].c
}

/**
 * Relleno como la foto de referencia: carne picada fina y jugosa que cubre casi toda la
 * medialuna, con apenas cebolla y morrón picados. Instanciado (1 draw call por capa).
 */
export function Filling({ seed = 11, lite = false }: { seed?: number; flat?: boolean; lite?: boolean }) {
  const crumbles = useMemo(() => {
    const rand = seeded(seed)
    const count = lite ? 110 : 175
    const geo = new THREE.DodecahedronGeometry(1, 0)
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.52, envMapIntensity: 0.35, flatShading: true })
    const mesh = new THREE.InstancedMesh(geo, mat, count)
    mesh.castShadow = !lite
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    const centers = [[-0.5, 0.48], [0.05, 0.62], [0.55, 0.45]] as const
    for (let i = 0; i < count; i++) {
      const cen = centers[Math.floor(rand() * centers.length)]
      let x = cen[0] + (rand() - 0.5) * 0.85
      let y = cen[1] + (rand() - 0.5) * 0.7
      const rad = Math.hypot(x / SX, y)
      if (rad > R - 0.52) { const k = (R - 0.52) / rad; x *= k; y *= k }
      y = Math.max(0.18, y)
      const s = 0.05 + rand() * 0.06
      dummy.position.set(x, y, Math.max(0.14, 0.32 - Math.min(...centers.map(cn => Math.hypot(x - cn[0], y - cn[1]))) * 0.18) + rand() * 0.06)
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3)
      dummy.scale.set(s * 1.5, s * 0.85, s * 1.1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.copy(MEAT_COLORS[Math.floor(rand() * MEAT_COLORS.length)])
      col.offsetHSL(0, 0, (rand() - 0.5) * 0.05)
      mesh.setColorAt(i, col)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    return mesh
  }, [seed, lite])

  const vegBits = useMemo(() => {
    const rand = seeded(seed + 77)
    const count = lite ? 34 : 54
    const geo = new THREE.BoxGeometry(1, 0.55, 0.7)
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, envMapIntensity: 0.4 })
    const mesh = new THREE.InstancedMesh(geo, mat, count)
    const dummy = new THREE.Object3D()
    const centers = [[-0.5, 0.48], [0.05, 0.62], [0.55, 0.45]] as const
    for (let i = 0; i < count; i++) {
      const cen = centers[Math.floor(rand() * centers.length)]
      let x = cen[0] + (rand() - 0.5) * 0.8
      let y = cen[1] + (rand() - 0.5) * 0.65
      const rad = Math.hypot(x / SX, y)
      if (rad > R - 0.52) { const k = (R - 0.52) / rad; x *= k; y *= k }
      y = Math.max(0.18, y)
      const s = 0.06 + rand() * 0.07
      dummy.position.set(x, y, Math.max(0.18, 0.38 - Math.min(...centers.map(cn => Math.hypot(x - cn[0], y - cn[1]))) * 0.18) + rand() * 0.06)
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3)
      dummy.scale.set(s * 1.6, s, s * 1.2)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, pickWeighted(rand, VEG_COLORS))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    return mesh
  }, [seed, lite])

  const mound = useMemo(
    () =>
      [
        { pos: [-0.5, 0.48, 0.07] as const, scale: [0.72, 0.46, 0.18] as const, rot: 0.4 },
        { pos: [0.05, 0.62, 0.09] as const, scale: [0.78, 0.5, 0.2] as const, rot: -0.3 },
        { pos: [0.55, 0.45, 0.06] as const, scale: [0.64, 0.42, 0.16] as const, rot: 0.9 },
      ],
    [],
  )

  return (
    <group>
      {mound.map((m, i) => (
        <mesh key={i} position={[m.pos[0], m.pos[1], m.pos[2]]} rotation={[0, 0, m.rot]} scale={[m.scale[0], m.scale[1], m.scale[2]]} castShadow>
          <sphereGeometry args={[1, 18, 12]} />
          <meshStandardMaterial color="#71402a" roughness={0.72} map={crustTexture()} bumpMap={crustBump()} bumpScale={1.8} roughnessMap={crustRoughness()} envMapIntensity={0.3} />
        </mesh>
      ))}
      <primitive object={crumbles} />
      <primitive object={vegBits} />
    </group>
  )
}

/** Vapor suave que sube del relleno (sprites que nacen, suben y se disipan). Se apaga con movimiento reducido. */
export function Steam({ count = 7, opacity = 1, motion = true }: { count?: number; opacity?: number; motion?: boolean }) {
  if (!motion) return null
  const refs = useRef<(THREE.Sprite | null)[]>([])
  useFrame(state => {
    const t = state.clock.elapsedTime
    refs.current.forEach((sp, i) => {
      if (!sp) return
      const ph = (t * 0.13 + i / count) % 1
      sp.position.set(Math.sin(ph * 8 + i * 1.7) * 0.22 * ph, 0.62 + ph * 0.55, 0.34 + ph * 0.95)
      const m = sp.material as THREE.SpriteMaterial
      m.opacity = Math.sin(ph * Math.PI) * 0.22 * opacity
      const s = 0.45 + ph * 0.9
      sp.scale.set(s, s, 1)
    })
  })
  return (
    <group>
      {Array.from({ length: count }).map((_, i) => (
        <sprite
          key={i}
          ref={el => {
            refs.current[i] = el
          }}
        >
          <spriteMaterial map={glowTexture()} transparent opacity={0} depthWrite={false} color="#fff3de" />
        </sprite>
      ))}
    </group>
  )
}

export type EmpanadaTint = { name: string; shell: string; braid: string }

/** Empanada cerrada lista para bandeja: dorada al horno o más oscura frita. */
export function EmpanadaClosed({ tint, seed = 5, lite = false }: { tint: EmpanadaTint; seed?: number; lite?: boolean }) {
  const geo = useMemo(() => empanadaShellGeometry(0.38, 0.22, seed), [seed])
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <Crust color={tint.shell} />
      </mesh>
      {/* una sola union: la costura va sobre el filo donde se encuentran las dos masas */}
      <Braid z={0.02} color={tint.braid} radial={1.0} lite={lite} />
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
  const baseGeo = useMemo(() => empanadaShellGeometry(0.12, 0.06, 3), [])
  const flapGeo = useMemo(() => empanadaShellGeometry(0.38, 0.22, 4), [])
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
      <Steam count={5} opacity={0.55} motion={!lite} />
      {/* tapa que se dobla sobre el relleno */}
      <group ref={flapRef}>
        <mesh geometry={flapGeo} position={[0, 0, 0.06]} castShadow receiveShadow>
          <Crust color={tint.shell} />
        </mesh>
        <group ref={braidWrapRef} position={[0, 0, 0.06]}>
          <Braid z={0.02} color={tint.braid} radial={1.0} lite={lite} />
        </group>
      </group>
    </group>
  )
}

/** Media empanada abierta para mostrar el relleno en primer plano. */
export function OpenEmpanada({ tint, lite = false }: { tint: EmpanadaTint; lite?: boolean }) {
  const baseGeo = useMemo(() => empanadaShellGeometry(0.12, 0.06, 6), [])
  const flapGeo = useMemo(() => empanadaShellGeometry(0.38, 0.22, 8), [])
  return (
    <group>
      <mesh geometry={baseGeo} position={[0, 0, -0.02]} castShadow receiveShadow>
        <Crust color="#eec27f" />
      </mesh>
      <group position={[0, 0, -0.08]}>
        <Filling seed={47} lite={lite} />
      </group>
      <Steam motion={!lite} />
      <group rotation={[-2.8, 0, 0]}>
        <mesh geometry={flapGeo} position={[0, 0, 0.05]} castShadow>
          <Crust color={tint.shell} />
        </mesh>
        <group position={[0, 0, 0.05]}>
          <Braid z={0.02} color={tint.braid} radial={1.0} lite={lite} />
        </group>
      </group>
    </group>
  )
}

export const TINTS: Record<'horno' | 'frita' | 'suave', EmpanadaTint> = {
  horno: { name: 'Al horno', shell: '#f2dcb4', braid: '#96683a' },
  frita: { name: 'Frita', shell: '#dba968', braid: '#7a4c20' },
  suave: { name: 'Dorada suave', shell: '#f7e7c4', braid: '#8a652e' },
}
