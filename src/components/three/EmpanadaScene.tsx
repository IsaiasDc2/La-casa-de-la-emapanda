import { Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EmpanadaClosed, EmpanadaPrep, OpenEmpanada, TINTS, type EmpanadaTint } from './EmpanadaModel'
import { Landscape } from './Landscape'
import { Clouds } from './Clouds'
import { IngredientsOrbit } from './IngredientsOrbit'
import { glowTexture } from './textures'

const STOPS_P = [0, 0.16, 0.34, 0.5, 0.66, 0.84, 1]
// Composición por escena: posición de la empanada y mira de cámara coordinadas.
// Desktop: la protagonista va al centro-derecha o centrada según el panel de texto de cada escena.
const EMP_POS: [number, number, number][] = [
  [1.35, -0.1, 0],
  [1.5, -0.15, -0.5],
  [0.2, -0.15, 0.2],
  [-1.5, 0, 0],
  [-0.9, 0.05, 0],
  [0, 0.1, -0.3],
  [0, 0.1, -0.3],
]
const LOOK_OFF: [number, number, number][] = [
  [-0.85, 0, 0],
  [-0.5, 0.1, -0.3],
  [-0.1, -0.25, 0.15],
  [0.5, 0.1, 0],
  [0.3, 0, 0],
  [0, 0.3, -0.2],
  [0, 0.3, -0.2],
]
const AZ = [36, 72, 18, -16, 20, 4, -8]
const EL = [17, 9, 22, 15, 34, 19, 14]
const DIST = [8.8, 9.6, 5.2, 9.0, 7.4, 10.8, 10.0]

const ss = (p: number, a: number, b: number) => THREE.MathUtils.smoothstep(THREE.MathUtils.clamp(p, a, b), a, b)
const win = (p: number, a: number, b: number, c: number, d: number) => ss(p, a, b) * (1 - ss(p, c, d))
const lerp = THREE.MathUtils.lerp

function sampleVec(p: number, stops: [number, number, number][], out: THREE.Vector3) {
  let i = 0
  while (i < STOPS_P.length - 2 && p > STOPS_P[i + 1]) i++
  const t = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((p - STOPS_P[i]) / (STOPS_P[i + 1] - STOPS_P[i]), 0, 1), 0, 1)
  out.set(
    lerp(stops[i][0], stops[i + 1][0], t),
    lerp(stops[i][1], stops[i + 1][1], t),
    lerp(stops[i][2], stops[i + 1][2], t),
  )
  return out
}
function sampleNum(p: number, stops: number[]) {
  let i = 0
  while (i < STOPS_P.length - 2 && p > STOPS_P[i + 1]) i++
  const t = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((p - STOPS_P[i]) / (STOPS_P[i + 1] - STOPS_P[i]), 0, 1), 0, 1)
  return lerp(stops[i], stops[i + 1], t)
}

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

/** Iluminación de entorno suave (reflejos realistas en masa y relleno) sin assets externos. */
function EnvironmentLights() {
  const gl = useThree(s => s.gl)
  const scene = useThree(s => s.scene)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const rt = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = rt.texture
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.45
    return () => {
      scene.environment = null
      rt.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

function VariantEmp({ tint, position, rotationY, scale = 1, lite = false }: { tint: EmpanadaTint; position: [number, number, number]; rotationY: number; scale?: number; lite?: boolean }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <Float speed={1.3}>
        <group rotation={[-0.62, 0, 0.05]} position={[0, -0.5, 0]}>
          <EmpanadaClosed tint={tint} lite={lite} />
        </group>
      </Float>
    </group>
  )
}

function InvalidateBridge({ register }: { register?: (fn: () => void) => void }) {
  const invalidate = useThree(s => s.invalidate)
  useEffect(() => {
    register?.(() => invalidate())
  }, [invalidate, register])
  return null
}

function SceneContent({ progressRef, mobile, reduced = false }: { progressRef: RefObject<number>; mobile: boolean; reduced?: boolean }) {
  const motionF = reduced ? 0 : 1
  // fps tapados por dispositivo: celular ~30, escritorio ~50, reducido ~8 (demand + invalidación).
  const invalidate = useThree(s => s.invalidate)
  useEffect(() => {
    const ms = reduced ? 120 : mobile ? 33 : 20
    const iv = setInterval(() => invalidate(), ms)
    return () => clearInterval(iv)
  }, [mobile, reduced, invalidate])
  const mainRef = useRef<THREE.Group>(null)
  const spinRef = useRef<THREE.Group>(null)
  const tiltRef = useRef<THREE.Group>(null)
  const flapRef = useRef<THREE.Group>(null)
  const fillingRef = useRef<THREE.Group>(null)
  const braidWrapRef = useRef<THREE.Group>(null)
  const openRef = useRef<THREE.Group>(null)
  const ingredientsRef = useRef<THREE.Group>(null)
  const variantsRef = useRef<THREE.Group>(null)
  const ovenLightRef = useRef<THREE.PointLight>(null)
  const particlesRef = useRef<THREE.Points>(null)

  const state = useRef({
    emp: new THREE.Vector3(...EMP_POS[0]),
    look: new THREE.Vector3(0.4, -0.2, 0),
    angle: 0.63,
    ingRot: 0,
    open: 0,
    ing: 0,
    flap: 0,
    prep: 0,
    variants: 0,
    mobileF: mobile ? 1 : 0,
  })
  const tmpEmp = useMemo(() => new THREE.Vector3(), [])
  const tmpLook = useMemo(() => new THREE.Vector3(), [])
  const tmpCam = useMemo(() => new THREE.Vector3(), [])

  const particleGeo = useMemo(() => {
    const n = mobile ? 90 : 340
    const pos = new Float32Array(n * 3)
    let seed = 99
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }
    for (let i = 0; i < n; i++) {
      pos[i * 3] = -10 + rand() * 20
      pos[i * 3 + 1] = -1 + rand() * 6.5
      pos[i * 3 + 2] = -13 + rand() * 17
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return geo
  }, [mobile])

  useFrame((three, delta) => {
    const d = Math.min(delta, 0.05)
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1)
    const s = state.current
    const t = three.clock.elapsedTime

    sampleVec(p, EMP_POS, tmpEmp)
    sampleVec(p, LOOK_OFF, tmpLook)
    const az = THREE.MathUtils.degToRad(sampleNum(p, AZ))
    const el = THREE.MathUtils.degToRad(sampleNum(p, EL))
    let dist = sampleNum(p, DIST)

    s.mobileF = THREE.MathUtils.damp(s.mobileF, mobile ? 1 : 0, 5, d)
    tmpEmp.x *= 1 - 0.92 * s.mobileF
    tmpEmp.y += 1.7 * s.mobileF * (reduced ? 0.5 : 1)
    dist *= 1 + 0.5 * s.mobileF
    // Retrato aleja las escenas con panel inferior para que nada quede tapado.
    if (s.mobileF > 0.01) dist *= 1 + 0.45 * s.mobileF * s.prep + 0.3 * s.mobileF * s.variants
    if (reduced) {
      // Banner fijo: cámara más cerca y centrada que en el recorrido a pantalla completa.
      dist = mobile ? 6.4 : 5.6
      tmpLook.set(mobile ? -0.25 : -1.1, -0.05, 0)
    }

    const openT = win(p, 0.255, 0.325, 0.405, 0.47)
    const ingT = win(p, 0.425, 0.5, 0.575, 0.64)
    const prepWin = win(p, 0.615, 0.665, 0.755, 0.815)
    const flapTarget = ss(p, 0.615, 0.675) * (1 - ss(p, 0.705, 0.775))
    const variantsTarget = ss(p, 0.805, 0.895)
    const closeup = win(p, 0.27, 0.34, 0.4, 0.46)
    if (s.mobileF > 0.01) dist *= 1 + 0.5 * s.mobileF * closeup
    const glow = win(p, 0.66, 0.74, 0.74, 0.84)

    s.emp.x = THREE.MathUtils.damp(s.emp.x, tmpEmp.x, 14, d)
    s.emp.y = THREE.MathUtils.damp(s.emp.y, tmpEmp.y, 14, d)
    s.emp.z = THREE.MathUtils.damp(s.emp.z, tmpEmp.z, 14, d)
    s.open = THREE.MathUtils.damp(s.open, openT, 9, d)
    s.ing = THREE.MathUtils.damp(s.ing, ingT, 9, d)
    s.flap = THREE.MathUtils.damp(s.flap, flapTarget, 9, d)
    s.prep = THREE.MathUtils.damp(s.prep, prepWin, 9, d)
    s.variants = THREE.MathUtils.damp(s.variants, variantsTarget, 11, d)

    // La cara de la empanada mira hacia +Z; con el tilt actual encara a cámara en az ≈ 0.
    // Gira suave en hero/viaje, se aquieta de frente en primer plano, preparación y presentación.
    const faceTarget = 0
    if (s.prep > 0.03 || s.variants > 0.03 || closeup > 0.5) {
      const turns = Math.round((s.angle - faceTarget) / (Math.PI * 2))
      const target = faceTarget + turns * Math.PI * 2
      s.angle = THREE.MathUtils.damp(s.angle, target, 4, d)
    } else {
      s.angle += d * 0.18 * (1 - closeup * 0.45) * motionF
    }

    if (mainRef.current) {
      mainRef.current.position.set(
        s.emp.x,
        s.emp.y + Math.sin(t * 1.05) * 0.05 * motionF + s.prep * 0.62,
        s.emp.z,
      )
    }
    if (spinRef.current) spinRef.current.rotation.y = s.angle
    if (tiltRef.current) {
      const targetTilt = -0.62 - s.prep * 0.73 + s.variants * 0.08
      tiltRef.current.rotation.x = THREE.MathUtils.damp(tiltRef.current.rotation.x, targetTilt, 4, d)
    }
    if (flapRef.current) flapRef.current.rotation.x = -2.7 * s.flap
    if (fillingRef.current) {
      const fillT = THREE.MathUtils.clamp(s.flap * 1.5 - 0.3, 0, 1)
      fillingRef.current.scale.set(0.55 + 0.45 * fillT, 0.55 + 0.45 * fillT, Math.max(0.001, fillT))
    }
    if (braidWrapRef.current) {
      const braidT = THREE.MathUtils.clamp((1 - s.flap) * 1.9 - 0.2, 0.001, 1)
      braidWrapRef.current.scale.setScalar(braidT)
    }
    if (openRef.current) {
      openRef.current.position.set(s.emp.x + 1.65 * (1 - 0.35 * s.mobileF), s.emp.y - 0.35 + 0.9 * s.mobileF, s.emp.z + 1.15)
      openRef.current.rotation.y = s.angle * 0.5 - 0.45
      openRef.current.scale.setScalar(Math.max(0.001, s.open * 0.74))
      openRef.current.visible = s.open > 0.01
    }
    if (ingredientsRef.current) {
      s.ingRot += d * 0.22
      ingredientsRef.current.position.set(s.emp.x, s.emp.y + 0.1 + 0.9 * s.mobileF, s.emp.z)
      ingredientsRef.current.rotation.y = s.ingRot
      ingredientsRef.current.scale.setScalar(Math.max(0.001, s.ing * (1 - 0.35 * s.mobileF)))
      ingredientsRef.current.visible = s.ing > 0.01
    }
    if (variantsRef.current) {
      variantsRef.current.position.set(s.emp.x, s.emp.y + 0.18, s.emp.z - 0.2)
      variantsRef.current.rotation.y = THREE.MathUtils.damp(variantsRef.current.rotation.y, -0.1, 2, d)
      variantsRef.current.scale.setScalar(Math.max(0.001, s.variants * (1 - 0.45 * s.mobileF)))
      variantsRef.current.visible = s.variants > 0.01
    }
    if (ovenLightRef.current) {
      ovenLightRef.current.position.set(s.emp.x, s.emp.y - 0.85, s.emp.z + 1.7)
      ovenLightRef.current.intensity = glow * 14
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y += d * 0.012 * motionF
      particlesRef.current.position.y = Math.sin(t * 0.24) * 0.18 * motionF
    }

    // Cámara cinematográfica: sigue el scroll 1:1 (sin parallax de puntero que compite con el gesto).
    if (!reduced) tmpLook.x *= 1 - 0.75 * s.mobileF
    tmpLook.add(s.emp)
    tmpLook.y += (reduced ? 0.25 : -1.4) * s.mobileF + 0.85 * s.mobileF * s.prep + 0.75 * s.mobileF * s.variants
    s.look.x = THREE.MathUtils.damp(s.look.x, tmpLook.x, 18, d)
    s.look.y = THREE.MathUtils.damp(s.look.y, tmpLook.y, 18, d)
    s.look.z = THREE.MathUtils.damp(s.look.z, tmpLook.z, 18, d)
    tmpCam.set(
      s.look.x + dist * Math.cos(el) * Math.sin(az),
      s.look.y + dist * Math.sin(el),
      s.look.z + dist * Math.cos(el) * Math.cos(az),
    )
    three.camera.position.x = THREE.MathUtils.damp(three.camera.position.x, tmpCam.x, 18, d)
    three.camera.position.y = THREE.MathUtils.damp(three.camera.position.y, tmpCam.y, 18, d)
    three.camera.position.z = THREE.MathUtils.damp(three.camera.position.z, tmpCam.z, 18, d)
    three.camera.lookAt(s.look)
  })

  const content: ReactNode = (
    <>
      <fog attach="fog" args={['#eaa66b', 20, 56]} />
      <EnvironmentLights />
      <ambientLight intensity={0.45} color="#ffd9b0" />
      <directionalLight
        position={[6, 10, 5]}
        intensity={2.25}
        color="#ffb066"
        castShadow
        shadow-mapSize={[mobile ? 1024 : 2048, mobile ? 1024 : 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-far={40}
      />
      <directionalLight position={[-7, 3.5, -6]} intensity={0.75} color="#ff8a4a" />
      <pointLight position={[0, 2, 6]} intensity={0.55} color="#ffe3c0" />
      <pointLight ref={ovenLightRef} color="#ff7a26" distance={9} decay={1.4} />

      <Landscape />
      {!reduced && <Clouds mobile={mobile} />}

      {/* protagonista */}
      <group ref={mainRef}>
        <group ref={spinRef}>
          <group ref={tiltRef} rotation={[-0.62, 0, 0.05]}>
            <group position={[0, -0.72, 0]}>
              <EmpanadaPrep flapRef={flapRef} fillingRef={fillingRef} braidWrapRef={braidWrapRef} tint={TINTS.horno} lite={mobile} />
            </group>
          </group>
        </group>
      </group>

      {/* abierta con relleno visible */}
      <group ref={openRef} visible={false}>
        <group rotation={[-1.32, 0, 0]} position={[0, -0.55, 0]}>
          <OpenEmpanada tint={TINTS.suave} lite={mobile} />
        </group>
      </group>

      <IngredientsOrbit groupRef={ingredientsRef} />

      {/* presentación de variedades */}
      <group ref={variantsRef} visible={false}>
        <VariantEmp tint={TINTS.frita} position={[-2.78, 0.05, -0.3]} rotationY={0.3} scale={0.78} lite={mobile} />
        <VariantEmp tint={TINTS.suave} position={[2.78, 0.05, -0.3]} rotationY={-0.3} scale={0.78} lite={mobile} />
        <VariantEmp tint={TINTS.horno} position={[0, 0.35, -1.95]} rotationY={0.12} scale={0.72} lite={mobile} />
      </group>

      {/* polvo dorado en el aire */}
      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial size={0.1} map={glowTexture()} transparent opacity={0.5} color="#ffc98a" depthWrite={false} sizeAttenuation />
      </points>
    </>
  )

  return content
}

export default function EmpanadaScene({
  progressRef,
  mobile,
  active,
  reduced = false,
  onReady,
  onError,
  registerInvalidate,
}: {
  progressRef: RefObject<number>
  mobile: boolean
  active: boolean
  reduced?: boolean
  onReady?: () => void
  onError?: () => void
  registerInvalidate?: (fn: () => void) => void
}) {
  return (
    <Canvas
      shadows="percentage"
      dpr={mobile ? [1, 1.25] : [1, 1.5]}
      frameloop={active ? 'demand' : 'never'}
      camera={{ fov: 44, near: 0.1, far: 140, position: [5.4, 1.6, 7.6] }}
      gl={{ antialias: !mobile, powerPreference: 'high-performance', alpha: true, stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.06
        onReady?.()
      }}
      onError={() => onError?.()}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <InvalidateBridge register={registerInvalidate} />
        <SceneContent progressRef={progressRef} mobile={mobile} reduced={reduced} />
      </Suspense>
    </Canvas>
  )
}
