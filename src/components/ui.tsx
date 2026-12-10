import { Component, useState, type CSSProperties, type ErrorInfo, type ImgHTMLAttributes, type ReactNode } from 'react'
import { ArrowUpRight, MessageCircle } from 'lucide-react'
import { restaurant, whatsappUrl } from '../data/restaurant'

/** Isotipo: empanada mordida. Los tres arcos cóncavos simulan el bocado en el borde superior. */
const BITTEN_PATH =
  'M8 33C7 20 17 8.5 30 7.2c4.5-.5 8.5.8 11.8 3a4.6 4.6 0 0 0 4.2-1.2 4.4 4.4 0 0 0 4.5 1.5 3.8 3.8 0 0 0 3.5 3.5c1.5 5 2.5 12 2 19C45 38.5 19 38.5 8 33Z'

export function Empanada({ className }: { className?: string }) {
  return (
    <svg className={className ? `brand-bite ${className}` : 'brand-bite'} width="49" height="33" viewBox="0 0 64 42" fill="none" aria-hidden="true">
      <path d={BITTEN_PATH} fill="currentColor" />
      <path
        d="M14 30.5c3-8.5 9.5-13.5 17.5-13.8 8.3-.3 15.5 4.8 18.5 13.8M20 29.5l3.2-2.4m3.6 3.4 3.2-2.4m3.6 2.9 3.2-2.4m3.6 2.4 3-2.2"
        stroke="rgba(90,50,10,0.55)"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g fill="currentColor">
        <circle className="crumb crumb-1" cx="47" cy="4.5" r="1.5" style={{ '--tx': '5px', '--ty': '-5px' } as CSSProperties} />
        <circle className="crumb crumb-2" cx="53" cy="6" r="1.15" style={{ '--tx': '7px', '--ty': '-3px' } as CSSProperties} />
        <circle className="crumb crumb-3" cx="56" cy="10" r="0.9" style={{ '--tx': '6px', '--ty': '1px' } as CSSProperties} />
      </g>
    </svg>
  )
}

export function Brand() {
  return (
    <a className="brand is-animated" href="#inicio" aria-label={`${restaurant.name}, inicio`}>
      <Empanada /><strong>{restaurant.name}</strong>
    </a>
  )
}

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="kicker">{children}</p>
}

export function Photo({ name, alt, className = '', mobile, ...props }: ImgHTMLAttributes<HTMLImageElement> & { name: string; alt: string; mobile?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <picture className={`photo ${className}`}>
      {failed ? <span className="photo-fallback" role={alt ? 'img' : undefined} aria-label={alt || undefined}><Empanada /></span> : <>
        {mobile && <source media="(max-width: 700px)" srcSet={`${import.meta.env.BASE_URL}images/${mobile}.webp`} />}
        <img src={`${import.meta.env.BASE_URL}images/${name}.webp`} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} {...props} />
      </>}
    </picture>
  )
}

/** Si algo falla al renderizar, el sitio sigue funcionando con un mensaje en vez de pantalla en blanco. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error('ErrorBoundary', error, info)
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="error-fallback" role="alert">
        <h1>¡Uy, algo no salió como esperábamos!</h1>
        <p>Pero las empanadas siguen calientes. Recargá la página para intentarlo de nuevo.</p>
        <button className="button button-primary" type="button" onClick={() => window.location.reload()}>
          Recargar la página
        </button>
      </div>
    )
  }
}

export function WhatsApp({ children = 'Consultar por WhatsApp', message, className = 'button button-outline' }: { children?: ReactNode; message?: string; className?: string }) {
  return <a href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer" className={className} aria-label={typeof children === 'string' ? `${children} (se abre en WhatsApp)` : undefined}><MessageCircle size={18} aria-hidden="true" />{children}<ArrowUpRight size={15} aria-hidden="true" /></a>
}
