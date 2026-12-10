import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown, ArrowUpRight, ShoppingBag } from 'lucide-react'
import { ingredients, products, restaurant, stages } from '../data/restaurant'
import { Kicker, Photo } from './ui'
import { JourneyLine } from './LineArt'



const SCENE_NAMES = ['La protagonista', 'El viaje', 'Primer plano', 'Ingredientes', 'Preparación', 'Las variedades']

function sceneIndex(p: number) {
  if (p < 0.12) return 0
  if (p < 0.3) return 1
  if (p < 0.45) return 2
  if (p < 0.62) return 3
  if (p < 0.8) return 4
  return 5
}

const EmpanadaScene = lazy(() => import('./three/EmpanadaScene'))

/** Recorrido 3D continuo: la cámara y los objetos se animan con el scroll (GSAP + Three.js). */
export function Journey() {
  const sectionRef = useRef<HTMLElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef(0)
  const labelRef = useRef<HTMLSpanElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const railDotsRef = useRef<NodeListOf<Element> | null>(null)
  const lastSceneRef = useRef(0)
  const invalidateRef = useRef<(() => void) | null>(null)
  const [ready, setReady] = useState(false)
  const [sceneMounted, setSceneMounted] = useState(false)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(true)
  const [mobile, setMobile] = useState(false)
  const reduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  useEffect(() => {
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setSceneMounted(true), { timeout: 1800 })
      return () => w.cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(() => setSceneMounted(true), 600)
    return () => window.clearTimeout(id)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)')
    const update = () => setMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const node = stickyRef.current
    if (!node) return
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0.02 })
    io.observe(node)
    return () => io.disconnect()
  }, [reduced])

  useEffect(() => {
    railDotsRef.current = railRef.current?.querySelectorAll('[data-dot]') ?? null
  }, [reduced])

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
            if (Math.abs(next - progressRef.current) < 0.0002) return
            progressRef.current = next
            if (invalidateRef.current) invalidateRef.current()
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
      if (panels[0]) show(panels[0], 0, 0.001, 0.055, 0.055)
      if (panels[1]) show(panels[1], 0.1, 0.06, 0.24, 0.06)
      if (panels[2]) show(panels[2], 0.29, 0.06, 0.41, 0.06)
      if (panels[3]) show(panels[3], 0.46, 0.06, 0.58, 0.06)
      if (panels[4]) show(panels[4], 0.63, 0.06, 0.76, 0.06)
      if (panels[5]) show(panels[5], 0.81, 0.06)
      // Líneas del norte que se dibujan a medida que avanza cada escena.
      const drawStarts = [0.004, 0.115, 0.3, 0.47, 0.64, 0.82]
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
      // Parallax fotográfico del fondo (fallback y apoyo) al salir del hero.
      gsap.to('.journey-fallback img', {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: true },
      })
    }, section)
    return () => ctx.revert()
  }, [reduced])

  if (reduced) {
    return (
      <section id="inicio" className="journey-static" aria-labelledby="journey-static-title">
        {/* Empanada 3D estática (sin giro ni cámara animada) para movimiento reducido. */}
        <div className="journey-static-canvas" ref={stickyRef}>
          <Photo name="cardones-atardecer" mobile="cardones-atardecer-mobile" alt="Cardones y cerros del norte argentino bajo un cielo de atardecer" className="journey-fallback" loading="eager" fetchPriority="high" />
          <div className={`journey-canvas-wrap${ready && !failed ? ' is-ready' : ''}`} aria-hidden="true">
            {sceneMounted && !failed && (
              <Suspense fallback={null}>
                <EmpanadaScene progressRef={progressRef} mobile={mobile} active={active} reduced onReady={() => setReady(true)} onError={() => setFailed(true)} />
              </Suspense>
            )}
          </div>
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
    <section id="inicio" ref={sectionRef} className="journey" aria-label="Recorrido 3D de las empanadas">
      <div className="journey-sticky" ref={stickyRef}>
        <Photo name="cardones-atardecer" mobile="cardones-atardecer-mobile" alt="Cardones y cerros del norte argentino bajo un cielo de atardecer" className="journey-fallback" loading="eager" fetchPriority="high" />
        <div className="journey-shade" aria-hidden="true" />
        <div className={`journey-canvas-wrap${ready && !failed ? ' is-ready' : ''}`} aria-hidden="true">
          {sceneMounted && !failed && (
            <Suspense fallback={null}>
              <EmpanadaScene
                progressRef={progressRef}
                mobile={mobile}
                active={active}
                onReady={() => setReady(true)}
                onError={() => setFailed(true)}
                registerInvalidate={fn => {
                  invalidateRef.current = fn
                }}
              />
            </Suspense>
          )}
        </div>
        <div className="journey-vignette" aria-hidden="true" />

        {/* Escena 0 — Protagonista */}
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

        {/* Escena 1 — Viaje por el paisaje */}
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

        {/* Escena 2 — Primer plano */}
        <div className="journey-scene scene-left" data-scene="2">
          <JourneyLine variant="camino" className="scene-line scene-line-camino" />
          <div className="wrap journey-scene-inner">
            <div className="scene-copy scene-copy-sm">
              <Kicker>Primer plano</Kicker>
              <h2>Repulgue a mano. <em>Relleno que se ve.</em></h2>
              <p className="body-copy">Masa dorada y fina, cerrada pliegue por pliegue. Cuando se abre, el relleno de carne o pollo llega entero a la mesa.</p>
            </div>
          </div>
        </div>

        {/* Escena 3 — Ingredientes flotantes */}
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

        {/* Escena 4 — Preparación artesanal */}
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

        {/* Escena 5 — Presentación */}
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
        <span className="sr-only">{restaurant.name}: con el scroll recorrés el paisaje del norte, el primer plano de la empanada con su relleno, los ingredientes, la preparación artesanal y las variedades. {SCENE_NAMES.join(', ')}.</span>
      </div>
    </section>
  )
}
