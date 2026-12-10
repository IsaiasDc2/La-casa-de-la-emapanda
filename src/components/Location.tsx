import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Camera, Clock3, MapPin, Menu, Phone, ShoppingBag, X } from 'lucide-react'
import { mapsUrl, nav, restaurant } from '../data/restaurant'
import { Brand, Kicker, WhatsApp } from './ui'
import { DrawLine } from './LineArt'

export function Navigation() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  return <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
    <div className="wrap header-inner">
      <Brand />
      <nav className="desktop-nav" aria-label="Navegación principal">{nav.map(([label, href], index) => <a key={href} className={index === 0 ? 'nav-home' : ''} href={href}>{label}</a>)}</nav>
      <div className="flex items-center gap-2">
        <a className="button header-order" href="#sabores" aria-label="Hacer mi pedido" onClick={() => setOpen(false)}><ShoppingBag size={16} /><span className="hidden sm:inline">Hacer mi pedido</span><span className="sm:hidden">Pedido</span></a>
        <button ref={toggleRef} className="icon-button mobile-toggle" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>{open ? <X size={23} /> : <Menu size={23} />}</button>
      </div>
      <nav id="mobile-nav" hidden={!open} className="mobile-nav" aria-label="Navegación móvil">
        {nav.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}<ArrowUpRight size={16} /></a>)}
      </nav>
    </div>
  </header>
}

const { location, city } = restaurant
const maps = encodeURIComponent(location.mapQuery)
const mapLink = mapsUrl

export function Contact() {
  return <section id="contacto" className="paper section-space">
    <DrawLine variant="camino" className="contact-line" />
    <div className="wrap grid items-center gap-10 md:grid-cols-2 lg:gap-[9%]">
      <div data-reveal>
        <Kicker>08 / Ubicación y contacto</Kicker><h2>Tu próximo antojo <em>está más cerca.</em></h2>
        <dl className="contact-list">
          <div><MapPin size={20} /><div><dt>Ubicación</dt><dd>{location.address || 'Dirección a confirmar'} · {city}</dd></div></div>
          <div><Clock3 size={20} /><div><dt>Horarios de atención</dt><dd>{location.hours || 'A confirmar'}</dd></div></div>
          <div><Phone size={20} /><div><dt>Teléfono · WhatsApp</dt><dd>{location.phone ? <a className="phone-link" href={`tel:+54${location.phone}`}>{location.phone}</a> : 'A confirmar'}</dd></div></div>
          {location.instagram && <div><Camera size={20} /><div><dt>Instagram</dt><dd><a href={location.instagram} target="_blank" rel="noopener noreferrer">Ver perfil</a></dd></div></div>}
        </dl>
        <WhatsApp className="button button-primary">Consultar por WhatsApp</WhatsApp>
        {!restaurant.whatsapp && <p className="body-copy mt-3">WhatsApp comercial a confirmar.</p>}
      </div>
      <figure className="map">
        <iframe title={`Ubicación: ${restaurant.name}, ${city}`} src={`https://maps.google.com/maps?q=${maps}&z=16&output=embed`} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
        <figcaption><a className="text-link" href={mapLink} target="_blank" rel="noopener noreferrer">Cómo llegar <ArrowUpRight size={17} /></a></figcaption>
      </figure>
    </div>
  </section>
}

export function Footer() {
  return <footer className="footer">
    <DrawLine variant="cerros" className="footer-line" />
    <div className="wrap grid gap-8 sm:grid-cols-3">
      <div><Brand /><p className="body-copy mt-4 max-w-xs">Empanadas argentinas hechas a mano, para disfrutar bocado a bocado.</p></div>
      <nav className="footer-links" aria-label="Navegación al pie">{nav.map(([label, href]) => <a key={href} href={href}>{label}</a>)}</nav>
      <div className="footer-links">
        <a href="#contacto">{location.address || city}</a>
        <a href="#contacto">{location.hours || 'Horarios a confirmar'}</a>
        <WhatsApp className="footer-social">Consultar por WhatsApp</WhatsApp>
        {location.instagram && <a href={location.instagram} target="_blank" rel="noopener noreferrer">Instagram <ArrowUpRight size={15} /></a>}
      </div>
    </div>
    <div className="wrap footer-end"><span>© {new Date().getFullYear()} {restaurant.name}. Todos los derechos reservados.</span><span>Hechas a mano. Hechas para compartir.</span></div>
  </footer>
}
