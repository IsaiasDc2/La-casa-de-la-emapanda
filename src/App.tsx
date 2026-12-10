'use client'

import { useRef } from 'react'
import { ArrowUpRight, ShoppingBag } from 'lucide-react'
import { Brand, ErrorBoundary, Kicker, Photo, WhatsApp } from './components/ui'
import { Navigation, Contact, Footer } from './components/Location'
import { Catalog } from './components/Catalog'
import { Story, useStoryMotion } from './components/Story'
import { Journey } from './components/Journey'
import { DrawLine } from './components/LineArt'

export default function App() {
  const scope = useRef<HTMLDivElement>(null)
  useStoryMotion(scope)
  return (
    <div ref={scope}>
      <a className="skip" href="#contenido">Ir al contenido</a>
      <Navigation />
      <main id="contenido" tabIndex={-1}>
        <ErrorBoundary>
        <Journey />
        <div className="valley-band">
          <div className="wrap flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
            <span>Valle Calchaquí</span>
            <a href="#paisaje">Cafayate <i aria-hidden="true" /> Animaná <i aria-hidden="true" /> Salta <ArrowUpRight size={17} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="line-band" aria-hidden="true"><DrawLine variant="cerros" /></div>
        <Catalog />
        <Story />
        <div className="line-band" aria-hidden="true"><DrawLine variant="rio" /></div>
        <section id="paisaje" className="valley-scene" aria-labelledby="valley-title">
          <figure className="valley-landscape">
            <Photo name="cerros-valle-calchaqui" mobile="cerros-valle-calchaqui-mobile" alt="Paisaje ilustrativo de viñedos al pie de cerros ocres y rojizos" />
            <DrawLine variant="cerros" className="valley-line" />
            <figcaption>Ilustración de paisaje · Valle Calchaquí</figcaption>
          </figure>
          <div className="wrap valley-content">
            <div className="valley-copy" data-reveal>
              <Kicker>Entre cerros y viñas</Kicker>
              <h2 id="valley-title">Las mejores historias <em>se comparten.</em></h2>
              <p className="body-copy max-w-md">Los cerros rojizos y los viñedos entre Cafayate y Animaná inspiran esta mesa. Unas empanadas al medio, una charla sin apuro y lugar para uno más.</p>
            </div>
            <figure className="valley-table" data-reveal>
              <Photo name="mesa-entre-vinas" alt="Empanadas y una copa de vino en una mesa frente a las vides" />
              <figcaption>Empanadas entre viñas</figcaption>
            </figure>
          </div>
        </section>
        <Contact />
        <section className="closing scenic text-center">
          <Photo name="bandeja-horneada" alt="" className="scenic-photo" />
          <div className="scenic-shade" />
          <div className="wrap relative z-10 grid justify-items-center" data-reveal>
            <Brand />
            <div className="mt-6"><Kicker>El próximo bocado</Kicker></div>
            <h2>¿Ya se te hizo <em>agua la boca?</em></h2>
            <p className="body-copy">Elegí tus favoritas y disfrutá el verdadero sabor de una buena empanada.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <a href="#sabores" className="button button-primary"><ShoppingBag size={18} />Hacer mi pedido<ArrowUpRight size={16} /></a>
              <WhatsApp />
            </div>
          </div>
        </section>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  )
}
