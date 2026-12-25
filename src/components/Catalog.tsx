import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { ArrowUpRight, Minus, Plus, ShoppingBag, X } from 'lucide-react'
import { categories, cookingPhotos, money, products, restaurant, type Category } from '../data/restaurant'
import { Kicker, Photo, WhatsApp } from './ui'
import { DrawLine } from './LineArt'

const REDUCED = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Inclinación 3D suave con sombra dinámica; sin estado de React (refs + CSS vars). */
function TiltCard({ children, index = 0 }: { children: ReactNode; index?: number }) {
  const ref = useRef<HTMLElement>(null)
  const onMove = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse' || REDUCED()) return
    const rect = el.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    el.style.setProperty('--rx', `${((0.5 - y) * 9).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((x - 0.5) * 11).toFixed(2)}deg`)
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
  }
  const onLeave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }
  return (
    <article ref={ref} className="product" style={{ animationDelay: `${index * 70}ms` }} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </article>
  )
}

export function Catalog() {
  const [filter, setFilter] = useState<Category>('Todas')
  const [order, setOrder] = useState<Record<number, number>>({})
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const visible = products.filter(product => filter === 'Todas' || product.cooking === filter)
  const selected = products.filter(product => order[product.id] > 0)
  const quantity = selected.reduce((sum, product) => sum + order[product.id], 0)
  const total = selected.reduce((sum, product) => sum + product.price * order[product.id], 0)
  const update = (id: number, delta: number) => setOrder(old => ({ ...old, [id]: Math.max(0, (old[id] ?? 0) + delta) }))
  const message = `Hola, quiero hacer un pedido de empanadas:\n${selected.map(product => `• ${order[product.id]} × ${product.name}`).join('\n')}\n¿Me confirmás disponibilidad y precio?`

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal()
    if (!open && dialog.current?.open) dialog.current.close()
  }, [open])

  return (
    <section id="sabores" className="paper section-space line-host">
      <DrawLine variant="cardon" className="draw-spot spot-catalog" />
      <div className="wrap">
        <div className="section-intro" data-reveal>
          <Kicker>Nuestros sabores</Kicker>
          <h2>Carne o pollo. <em>Fritas o al horno.</em></h2>
          <p className="body-copy">Elegí el relleno y la cocción que más te gusten. Podés combinar las cuatro variedades en un solo pedido.</p>
        </div>
        <div className="catalog-bar">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por cocción">
            {categories.map(category => (
              <button key={category} className="filter" type="button" aria-pressed={filter === category} onClick={() => setFilter(category)}>
                {category}
              </button>
            ))}
          </div>
          <button className="button button-primary" onClick={() => setOpen(true)}>
            <ShoppingBag size={17} />Mi pedido ({quantity})
          </button>
        </div>
        <p className="catalog-note" aria-live="polite">
          {visible.length} variedades{restaurant.referencePrices && ' · Precios de referencia por unidad'}
        </p>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4 product-grid">
          {visible.map((product, i) => (
            <TiltCard key={product.id} index={i}>
              <Photo {...cookingPhotos[product.cooking]} className="product-photo" />
              <div className="flex flex-1 flex-col p-5">
                <div className="product-tags">
                  <span className="category">{product.cooking}</span>
                  <span className="product-unit">Por unidad</span>
                </div>
                <h3>{product.name}</h3>
                <p className="body-copy mb-5">{product.description}</p>
                <div className="product-bottom mt-auto">
                  <strong>{money(product.price)}</strong>
                  <span className="inline-flex items-center gap-1">
                    {order[product.id] > 0 && (
                      <>
                        <button className="icon-button qty-mini" type="button" aria-label={`Quitar una de ${product.name}`} onClick={() => update(product.id, -1)}>
                          <Minus size={14} />
                        </button>
                        <span className="qty-count" role="status">{order[product.id]} de {product.name}</span>
                      </>
                    )}
                    <button
                      className="text-link"
                      type="button"
                      onClick={() => update(product.id, 1)}
                      aria-label={`Agregar ${product.name} al pedido`}
                    >
                      Pedir<ArrowUpRight size={16} />
                    </button>
                  </span>
                </div>
              </div>
            </TiltCard>
          ))}
        </div>
        <dialog className="order-dialog" ref={dialog} onClose={() => setOpen(false)} aria-labelledby="order-title">
          <div className="order-inner">
            <div className="flex items-center justify-between gap-4">
              <h3 id="order-title">Mi pedido</h3>
              <button className="icon-button" aria-label="Cerrar pedido" onClick={() => setOpen(false)}><X size={22} /></button>
            </div>
            {selected.length ? (
              <>
                <ul className="order-list">
                  {selected.map(product => (
                    <li key={product.id}>
                      <span><strong>{product.name}</strong><br />{money(product.price * order[product.id])}</span>
                      <div className="quantity">
                        <button className="icon-button" aria-label={`Quitar una de ${product.name}`} onClick={() => update(product.id, -1)}><Minus size={16} /></button>
                        <span aria-live="polite">{order[product.id]}</span>
                        <button className="icon-button" aria-label={`Agregar una de ${product.name}`} onClick={() => update(product.id, 1)}><Plus size={16} /></button>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="flex justify-between gap-4 py-5">
                  <strong>{restaurant.referencePrices ? 'Total estimado' : 'Total'}</strong>
                  <strong>{money(total)}</strong>
                </p>
                {!restaurant.whatsapp && (
                  <p className="body-copy mb-4">El número del local aún no está configurado. WhatsApp te pedirá elegir un destinatario; el pedido no se envía automáticamente.</p>
                )}
                <WhatsApp className="button button-primary" message={message}>Continuar en WhatsApp</WhatsApp>
              </>
            ) : (
              <p className="body-copy py-6">Todavía no elegiste ningún sabor. Elegí una empanada y tocá «Pedir» para sumarla.</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <button className="text-link" onClick={() => setOpen(false)}>Seguir eligiendo</button>
            </div>
          </div>
        </dialog>
      </div>
    </section>
  )
}
