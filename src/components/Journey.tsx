import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown, ArrowUpRight, ShoppingBag } from 'lucide-react'
import { ingredients, products, restaurant, stages } from '../data/restaurant'
import { Kicker, Photo } from './ui'
import { JourneyLine } from './LineArt'
import { ParallaxPlate } from './ParallaxPlate'

const SCENE_NAMES = ['La protagonista', 'El viaje', 'Primer plano', 'Ingredientes', 'Preparación', 'Las variedades']

function sceneIndex(p: number) {
  if (p < 0.16) return 0
  if (p < 0.34) return 1
  if (p < 0.5) return 2
  if (p < 0.66) return 3
  if (p < 0.82) return 4
  return 5
}

const prefersReduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

type OrientationEvent = DeviceOrientationEvent & { requestPermission?: () => Promise<string> }

/**
 * Recorrido continuo: fondo de cardones + foto de empanadas con parallax por depth map.
 * El plato sigue al cursor (desktop) o al giroscopio (celular); el scroll mueve escenas y zoom.
 */
export function Journey() {
  const sectionRef = useRef<HTMLElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const plateRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const railDotsRef = useRef<NodeListOf<Element> | null>(null)
  const lastSceneRef = useRef(0)
  const pointerRef = useRef({ x: 0, y: 0 })
  const [active, setActive] = useState(true)
  const [gyroReady, setGyroReady] = useState(false)
  const [gyroOffer, setGyroOffer] = useState(false)

  // Fondo público (desktop) en el recorrido animado; en reducido va la foto completa sin parallax.
  const reduced = prefersReduced()

  useEffect(() => {
    railDotsRef.current = railRef.current?.querySelectorAll('[data-dot]') ?? null
  }, [])

  // Pausa del parallax fuera de pantalla.
  useEffect(() => {
    const node = stickyRef.current
    if (!node) return
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0.02 })
    io.observe(node)
    return () => io.disconnect()
  }, [])

  // Cursor → desplazamiento suave de la foto (máx. 24px vía shader).
  useEffect(() => {
    if (reduced) return
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2
      pointerRef.current.y = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [reduced])

  // Giroscopio: iPhone pide permiso con un toque; Android se activa solo si está disponible.
  useEffect(() => {
    if (reduced) return
    const DOE = window.DeviceOrientationEvent as unknown as OrientationEvent | undefined
    if (!DOE) return
    if (typeof DOE.requestPermission === 'function') {
      setGyroOffer(true)
      return undefined
    }
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      pointerRef.current.x = Math.max(-1, Math.min(1, e.gamma / 25))
      pointerRef.current.y = Math.max(-1, Math.min(1, (e.beta - 45) / 25))
      setGyroReady(true)
    }
    window.addEventListener('deviceorientation', onOrient, { passive: true })
    return () => window.removeEventListener('deviceorientation', onOrient)
  }, [reduced])

  async function enableGyro() {
    const DOE = window.DeviceOrientationEvent as unknown as OrientationEvent | undefined
    if (!DOE?.requestPermission) return
    try {
      const res = await DOE.requestPermission()
      if (res === 'granted') {
        setGyroOffer(false)
        setGyroReady(true)
        const onOrient = (e: DeviceOrientationEvent) => {
          if (e.gamma == null || e.beta == null) return
          pointerRef.current.x = Math.max(-1, Math.min(1, e.gamma / 25))
          pointerRef.current.y = Math.max(-1, Math.min(1, (e.beta - 45) / 25))
        }
        window.addEventListener('deviceorientation', onOrient, { passive: true })
      }
    } catch {
      setGyroOffer(false)
    }
  }

  // Parallax continuo + zoom del plato según el scroll (todo con transform, sin layout).
  useEffect(() => {
    if (reduced) return
    let raf = 0
    const cur = { x: 0, y: 0, z: 1, rx: 0, ry: 0 }
    const tick = () => {
      const el = plateRef.current
      if (el && active) {
        const p = (el.closest('.journey') as HTMLElement | null)?.dataset.prog
        const prog = p ? parseFloat(p) : 0
        const tx = pointerRef.current.x
        const ty = pointerRef.current.y
        cur.x += (tx - cur.x) * 0.06
        cur.y += (ty - cur.y) * 0.06
        const tz = 1 + prog * 0.12 + (1 - Math.abs(cur.x)) * 0.02
        const trx = -cur.y * 3.5
        const try_ = cur.x * 4.5
        cur.z += (tz - cur.z) * 0.08
        cur.rx += (trx - cur.rx) * 0.06
        cur.ry += (try_ - cur.ry) * 0.06
        // Al avanzar, el plato sube y se achica: nunca queda bajo los paneles de texto.
        const rise = -prog * window.innerHeight * 0.18
        const shrink = 1 - prog * 0.28
        el.style.transform = `translate3d(${cur.x * 14}px, ${cur.y * 10 + rise}px, 0) rotateX(${cur.rx}deg) rotateY(${cur.ry}deg) scale(${cur.z * shrink})`
        const canvas = el.querySelector('canvas')
        if (canvas) {
          ;(canvas as HTMLCanvasElement & { __parallax?: { x: number; y: number } }).__parallax = { x: cur.x, y: cur.y }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduced, active])

  useEffect(() => {
    if (reduced) return
    gsap.registerPlugin(ScrollTrigger)
    ScrollTrigger.config({ ignoreMobileResize: true })
    const section = sectionRef.current
    if (!section) return
    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray<HTMLElement>('[data-scene]', section)
      panels.forEach((panel, i) => gsap.set(panel, { autoAlpha: i === 0 ? 1 : 0, y: i === 0 ? 0 : 28 }))
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: self => {
            const next = self.progress
            section.dataset.prog = String(next)
            const idx = sceneIndex(next)
            if (idx !== lastSceneRef.current) {
              lastSceneRef.current = idx
              if (labelRef.current) labelRef.current.textContent = `0${idx + 1} / 06 — ${SCENE_NAMES[idx]}`
              railDotsRef.current?.forEach((dot, i) => dot.classList.toggle('is-active', i === idx))
            }
          },
        },
      })
      tl.to({}, { duration: 1 }, 0)
      const show = (panel: HTMLElement, inAt: number, inDur: number, outAt?: number, outDur = 0.06) => {
        tl.to(panel, { autoAlpha: 1, y: 0, duration: inDur, ease: 'power2.out' }, inAt)
        if (outAt !== undefined) tl.to(panel, { autoAlpha: 0, y: -22, duration: outDur, ease: 'power1.in' }, outAt)
      }
      if (panels[0]) show(panels[0], 0, 0.001, 0.08, 0.06)
      if (panels[1]) show(panels[1], 0.13, 0.06, 0.28, 0.06)
      if (panels[2]) show(panels[2], 0.33, 0.06, 0.46, 0.06)
      if (panels[3]) show(panels[3], 0.51, 0.06, 0.62, 0.06)
      if (panels[4]) show(panels[4], 0.67, 0.06, 0.79, 0.06)
      if (panels[5]) show(panels[5], 0.84, 0.06)
      const drawStarts = [0.004, 0.14, 0.34, 0.52, 0.68, 0.85]
      panels.forEach((panel, i) => {
        const targets = Array.from(panel.querySelectorAll<SVGGeometryElement>('[data-draw-path]'))
        if (!targets.length) return
        targets.forEach(t => {
          try {
            const len = t.getTotalLength()
            gsap.set(t, { strokeDasharray: len, strokeDashoffset: i === 0 ? len * 0.45 : len })
          } catch {
            /* sin geometría medible: queda visible */
          }
        })
        tl.to(targets, { strokeDashoffset: 0, duration: 0.075, ease: 'none' }, drawStarts[i] ?? 0)
      })
      gsap.to('.journey-fallback img', {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: true },
      })
      gsap.to('.plate-shadow', {
        y: () => -window.innerHeight * 0.12,
        scale: 0.8,
        opacity: 0.55,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: true },
      })
      gsap.to('.plate-parallax', {
        y: () => -window.innerHeight * 0.04,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: true },
      })
    }, section)
    return () => ctx.revert()
  }, [reduced])

  if (reduced) {
    return (
      <section id="inicio" className="journey-static" aria-labelledby="journey-static-title">
        <div className="journey-static-canvas" ref={stickyRef}>
          <Photo name="cardones-atardecer" mobile="cardones-atardecer-mobile" alt="Cardones y cerros del norte argentino bajo un cielo de atardecer" className="journey-fallback" loading="eager" fetchPriority="high" />
          <Photo name="empanada-plato" alt="Cuatro empanadas doradas con repulgue trenzado sobre un plato oscuro" className="journey-static-plate" loading="eager" fetchPriority="high" />
          <div className="journey-shade" aria-hidden="true" />
        </div>
        <div className="wrap journey-static-copy">
          <Kicker>Inspiración salteña · Hechas a mano</Kicker>
          <h1 id="journey-static-title">El sabor del norte, <em>en cada mordisco.</em></h1>
          <p className="body-copy">Empanadas artesanales, elaboradas con tradición, ingredientes seleccionados y mucho sabor. Carne y pollo, fritas o al horno.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#sabores" className="button button-primary"><ShoppingBag size={18} />Descubrir sabores</a>
            <a className="button button-outline" href="#historia">Conocé nuestra historia</a>
          </div>
          <div className="journey-static-scenes">
            {SCENE_NAMES.slice(1).map((name, i) => (
              <article key={name}>
                <p className="kicker">0{i + 2} / {name}</p>
                <p className="body-copy">
                  {i === 0 && 'Cerros rojizos, cardones y caminos de tierra del norte inspiran esta mesa.'}
                  {i === 1 && 'Repulgue hecho a mano, pliegue por pliegue, y relleno de carne o pollo.'}
                  {i === 2 && ingredients.map(([n]) => n).join(' · ') + '.'}
                  {i === 3 && stages.map(s => s.name).join(' · ') + '.'}
                  {i === 4 && `${products.length} variedades: ${products.map(p => p.name).join(' · ')}.`}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section id="inicio" ref={sectionRef} className="journey" aria-label="Recorrido de las empanadas">
      <div className="journey-sticky" ref={stickyRef}>
        <Photo name="cardones-atardecer" mobile="cardones-atardecer-mobile" alt="Cardones y cerros del norte argentino bajo un cielo de atardecer" className="journey-fallback" loading="eager" fetchPriority="high" />
        <div className="plate-shadow" aria-hidden="true" />
        <div ref={plateRef} className="plate-parallax">
          <ParallaxPlate active={active} pointerRef={pointerRef} />
        </div>
        <div className="journey-shade" aria-hidden="true" />
        <div className="journey-vignette" aria-hidden="true" />

        <div className="journey-scene scene-left" data-scene="0">
          <JourneyLine variant="cerros" className="journey-cerro" />
          <div className="wrap journey-scene-inner">
            <div className="scene-copy">
              <div data-hero><Kicker>Inspiración salteña · Hechas a mano</Kicker></div>
              <h1 data-hero>El sabor del norte,<br /><em>en cada mordisco.</em></h1>
              <p data-hero className="hero-description">Empanadas artesanales, elaboradas con tradición, ingredientes seleccionados y mucho sabor. Carne y pollo, fritas o al horno.</p>
              <div data-hero className="flex flex-wrap gap-3">
                <a href="#sabores" className="button button-primary"><ShoppingBag size={18} />Descubrir sabores<ArrowUpRight size={16} /></a>
                <a className="button button-outline" href="#historia">Conocé nuestra historia</a>
              </div>
              {gyroOffer && !gyroReady && (
                <button type="button" className="gyro-button" onClick={enableGyro}>
                  Mové el teléfono: activar el efecto 3D
                </button>
              )}
            </div>
          </div>
          <div className="hero-bottom journey-hero-bottom">
            <a
              href="#sabores"
              className="scroll-link"
              onClick={e => {
                e.preventDefault()
                window.scrollBy({ top: window.innerHeight * 0.92, behavior: 'smooth' })
              }}
            >
              <span><ArrowDown size={16} /></span>DESLIZÁ PARA DESCUBRIR
            </a>
            <span className="hero-index"><b>01</b><i />06</span>
          </div>
        </div>

        <div className="journey-scene scene-bottom-left" data-scene="1" aria-hidden="false">
          <JourneyLine variant="aves" className="scene-line scene-line-aves" />
          <div className="wrap journey-scene-inner">
            <div className="scene-copy scene-copy-sm">
              <Kicker>El viaje · Valle Calchaquí</Kicker>
              <h2>Entre cerros, cardones <em>y camino de tierra.</em></h2>
              <p className="body-copy">Cerros rojizos y ocres, cardones en primer plano y vegetación autóctona. El paisaje del norte es la mesa donde nacen estas empanadas.</p>
            </div>
          </div>
        </div>

        <div className="journey-scene scene-left" data-scene="2">
          <JourneyLine variant="camino" className="scene-line scene-line-camino" />
          <div className="wrap journey-scene-inner">
            <div className="scene-copy scene-copy-sm">
              <Kicker>Primer plano</Kicker>
              <h2>Repulgue a mano. <em>Textura que se ve.</em></h2>
              <p className="body-copy">Masa dorada y fina, cerrada pliegue por pliegue. Cuatro empanadas en un plato oscuro, como salen del horno.</p>
            </div>
          </div>
        </div>

        <div className="journey-scene scene-right" data-scene="3">
          <JourneyLine variant="cardon" className="scene-line scene-line-cardon" />
          <div className="wrap journey-scene-inner">
            <div className="scene-copy scene-copy-sm">
              <Kicker>Ingredientes</Kicker>
              <h2>Lo de siempre, <em>elegido con cuidado.</em></h2>
              <ul className="ingredient-chips" aria-label="Ingredientes">
                {ingredients.map(([name]) => <li key={name}>{name}</li>)}
              </ul>
              <p className="body-copy">Carne cortada a cuchillo, cebolla cocida despacio y condimentos medidos: pimentón, comino y un toque de pimienta.</p>
            </div>
          </div>
        </div>

        <div className="journey-scene scene-right" data-scene="4">
          <JourneyLine variant="rio" className="scene-line scene-line-rio" />
          <div className="wrap journey-scene-inner">
            <div className="scene-copy scene-copy-sm">
              <Kicker>Preparación artesanal</Kicker>
              <h2>De la preparación <em>a la mordida.</em></h2>
              <ol className="prep-steps">
                {stages.map((stage, i) => (
                  <li key={stage.name}><span>0{i + 1}</span>{stage.name}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        <div className="journey-scene scene-top-center" data-scene="5">
          <JourneyLine variant="cerros" className="scene-line scene-line-cerros" />
          <div className="wrap journey-scene-inner">
            <div className="scene-copy scene-copy-center">
              <Kicker>{`Las ${products.length} variedades`}</Kicker>
              <h2>Cuatro formas <em>de antojarse.</em></h2>
              <p className="body-copy">Elegí tu favorita y armá tu pedido: podés combinar todas en un solo pedido.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3 scene-cta">
                <a href="#sabores" className="button button-primary"><ShoppingBag size={18} />Hacer mi pedido<ArrowUpRight size={16} /></a>
              </div>
            </div>
          </div>
        </div>

        <div className="journey-rail" ref={railRef} aria-hidden="true">
          {SCENE_NAMES.map((name, i) => <span key={name} data-dot className={i === 0 ? 'is-active' : ''} />)}
        </div>
        <span className="journey-label" aria-hidden="true"><span ref={labelRef}>01 / 06 — {SCENE_NAMES[0]}</span></span>
        <span className="sr-only">{restaurant.name}: con el scroll recorrés el paisaje del norte, el primer plano de las empanadas, los ingredientes, la preparación artesanal y las variedades. {SCENE_NAMES.join(', ')}.</span>
      </div>
    </section>
  )
}
