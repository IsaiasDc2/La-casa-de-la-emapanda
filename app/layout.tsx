import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '../src/index.css'
import { restaurant } from '../src/data/restaurant'

const title = `${restaurant.name} — Empanadas artesanales argentinas`

export const metadata: Metadata = {
  title,
  description: 'Empanadas artesanales de carne y pollo, fritas o al horno. Elegí tus favoritas y prepará tu pedido por WhatsApp.',
  icons: { icon: '/repulgue.svg' },
  openGraph: { locale: 'es_AR', type: 'website', title },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="es-AR"><body>{children}</body></html>
}
