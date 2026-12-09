import { type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowDownRight } from 'lucide-react'
import { Empanada, Kicker, Photo } from './ui'
import { DrawLine } from './LineArt'
import { ingredients, restaurant, stages } from '../data/restaurant'

const chapter = (n: number) => String(n).padStart(2, '0')

export function useStoryMotion(scope: RefObject<HTMLDivElement | null>) {
  useGSAP(() => {
    gsap.registerPlugin(ScrollTrigger)
    ScrollTrigger.config({ ignoreMobileResize: true })
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-hero]', { opacity: 0.72, y: 16, stagger: 0.105, duration: 0.8, ease: 'power2.out' })
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach(node => {
        gsap.from(node, { opacity: 0.52, y: 22, duration: 0.68, ease: 'power2.out', scrollTrigger: { trigger: node, start: 'top 91%', once: true } })
      })
    })
    media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.to('.hero-photo img', { scale: 1.045, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      gsap.fromTo('.history-photo img', { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.history', scrub: true } })
      gsap.to('.oven .scenic-photo img', { scale: 1.045, ease: 'none', scrollTrigger: { trigger: '.oven', scrub: true } })
      const frames = gsap.utils.toArray<HTMLElement>('.process-frame')
      const steps = gsap.utils.toArray<HTMLElement>('.process-step')
      const show = (index: number) => gsap.to(frames, { opacity: (i) => i === index ? 1 : 0, duration: 0.5, overwrite: true })
      gsap.set(frames.slice(1), { opacity: 0 })
      ScrollTrigger.create({ trigger: '.process-track', pin: '.process-visual', start: 'top 14%', end: 'bottom 75%', pinSpacing: false })
      steps.forEach((step, index) => ScrollTrigger.create({
        trigger: step,
        start: 'top 57%',
        onEnter: () => show(index),
        onLeaveBack: () => show(Math.max(0, index - 1)),
      }))
    })
    return () => media.revert()
  }, { scope })
}

export function Story() {
  return <>
    <section id="historia" className="history section-space line-host">
      <DrawLine variant="aves" className="draw-spot spot-aves" />
      <div className="wrap grid items-center gap-10 md:grid-cols-[0.9fr_1.1fr] lg:gap-[9%]">
        <div data-reveal>
          <Kicker>02 / Nuestra historia</Kicker>
          <h2>Una tradición que se disfruta <em>en cada mordisco.</em></h2>
          <p className="body-copy">En {restaurant.name} seguimos un ritual de siempre: estirar la masa, preparar los rellenos de carne y pollo y cerrar cada empanada a mano. Después, al horno o a la fritura, según cómo te gusten.</p>
          <a className="text-link" href="#ingredientes">Del ingrediente a la mesa <ArrowDownRight size={18} /></a>
        </div>
        <figure className="relative">
          <Photo className="history-photo" name="bandeja-horneada" alt="Bandeja de empanadas recién horneadas con distintos repulgues" />
          <span className="history-stamp"><Empanada /><small>HECHAS A MANO</small></span>
          <figcaption className="image-caption"><span>FIG. 01</span> Una tanda recién salida del horno.</figcaption>
        </figure>
      </div>
    </section>
    <section id="ingredientes" className="paper section-space">
      <div className="wrap">
        <div className="section-intro" data-reveal><Kicker>03 / Los ingredientes</Kicker><h2>La calidad empieza <em>desde adentro.</em></h2><p className="body-copy">Seis ingredientes de todos los días. Elegidos con cuidado, hacen toda la diferencia.</p></div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-8">
          {ingredients.map(([name, description], index) => <article data-reveal key={name}>
            <div className="relative"><Photo name={`ingredientes-${index + 1}`} alt={name} className="ingredient-photo" /><span className="tile-number">{chapter(index + 1)}</span></div>
            <h3>{name}</h3><p className="body-copy">{description}</p>
          </article>)}
        </div>
      </div>
    </section>
    <section className="process section-space">
      <div className="wrap">
        <div className="section-intro" data-reveal><Kicker>04 / El arte de prepararlas</Kicker><h2>Hechas a mano. <em>Como deben ser.</em></h2></div>
        <div className="process-track">
          <div className="process-visual" aria-hidden="true">
            {stages.map(stage => <Photo key={stage.name} name={stage.image} alt="" className="process-frame" />)}
          </div>
          <ol className="process-list">
            {stages.map((stage, index) => <li className="process-step" key={stage.name}>
              <Photo className="step-photo" name={stage.image} alt={stage.alt} />
              <div><p className="kicker">Paso {chapter(index + 1)} / 05</p><h3>{stage.name}</h3><p className="body-copy">{stage.text}</p></div>
            </li>)}
          </ol>
        </div>
      </div>
    </section>
    <section className="scenic oven">
      <Photo name="horno-a-lena" alt="Horno de ladrillo con la leña encendida" className="scenic-photo portrait-scene" />
      <div className="scenic-shade" />
      <div className="wrap relative z-10" data-reveal>
        <Kicker>05 / El momento del horno</Kicker><h2>El secreto está <em className="block">en el punto justo.</em></h2>
        <p className="body-copy max-w-sm">Cuando la masa se dora y el repulgue cruje, salen del horno. Lo difícil es esperar el primer bocado.</p>
      </div>
    </section>
  </>
}
