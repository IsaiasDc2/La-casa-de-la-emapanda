type Location = { address: string; hours: string; phone: string; instagram: string; mapQuery: string }

export const restaurant = {
  name: 'La Casa de la Empanada',
  city: 'Animaná, Salta, Argentina',
  whatsapp: '543875038946', // WhatsApp comercial para pedidos (AR + Salta 387 + 5038946).
  currency: 'ARS',
  referencePrices: true,
  location: {
    address: 'Animaná, Salta',
    hours: 'Viernes a domingo · 11:00 a 13:00',
    phone: '+54 387 503 8946',
    instagram: '',
    mapQuery: '23J3+82 Animana, Salta',
  } satisfies Location,
}

export const mapsUrl = 'https://maps.app.goo.gl/HPNf55cfVkXDsLVw7?g_st=aw'

export const nav = [
  ['Inicio', '#inicio'], ['Nuestra historia', '#historia'], ['Sabores', '#sabores'], ['Contacto', '#contacto'],
]

export const categories = ['Todas', 'Al horno', 'Fritas'] as const
export type Category = (typeof categories)[number]
type Cooking = Exclude<Category, 'Todas'>
type Product = { id: number; name: string; description: string; cooking: Cooking; price: number }

export const cookingPhotos = {
  'Al horno': { name: 'empanadas-artesanales', alt: 'Empanadas doradas con repulgue trenzado', mobile: 'empanadas-artesanales-mobile' },
  Fritas: { name: 'empanadas-fritas', alt: 'Empanadas doradas servidas en una fuente de barro' },
} satisfies Record<Cooking, { name: string; alt: string; mobile?: string }>

export const products: Product[] = [
  { id: 1, name: 'Carne al horno', description: 'Relleno de carne en una masa dorada al horno.', cooking: 'Al horno', price: 2800 },
  { id: 2, name: 'Pollo al horno', description: 'Relleno de pollo y un repulgue dorado al horno.', cooking: 'Al horno', price: 2800 },
  { id: 3, name: 'Frita de carne', description: 'Relleno de carne con una masa frita y crocante.', cooking: 'Fritas', price: 2800 },
  { id: 4, name: 'Frita de pollo', description: 'Relleno de pollo con una masa frita y crocante.', cooking: 'Fritas', price: 2800 },
]

export const ingredients = [
  ['Carne seleccionada', 'Cortada a cuchillo para conservar la textura y los jugos.'],
  ['Cebolla fresca', 'Cocida despacio hasta que suelte su dulzor natural.'],
  ['Condimentos', 'Pimentón, comino y apenas un toque de pimienta.'],
  ['Aceitunas', 'El contraste salado que despierta el relleno.'],
  ['Huevo', 'Picado a mano, como pide la receta clásica.'],
  ['Masa artesanal', 'Estirada fina para que salga liviana y crocante.'],
]

export const stages = [
  { name: 'Elegimos lo mejor', text: 'Todo empieza por mirar de cerca: el color de la carne, la frescura de la cebolla y el aroma de las especias.', image: 'ingredientes-1', alt: 'Carne fresca cortada a cuchillo' },
  { name: 'Cocinamos el relleno', text: 'Preparamos por separado los rellenos de carne y de pollo y los dejamos descansar antes de armar las empanadas.', image: 'sabores-1', alt: 'Empanada abierta con relleno de carne' },
  { name: 'Estiramos la masa', text: 'Amasamos y dejamos descansar antes de estirar. Buscamos una masa fina que no se rompa al doblarla.', image: 'ingredientes-6', alt: 'Bollos de masa sobre la mesa de trabajo' },
  { name: 'Rellenamos y hacemos el repulgue', text: 'Cerramos cada empanada a mano, pliegue por pliegue, para que el relleno llegue jugoso a la mesa.', image: 'historia', alt: 'Manos cerrando una empanada con repulgue' },
  { name: 'Doramos al horno o en la fritura', text: 'Las cocinamos de dos maneras: al horno para dorar el repulgue, o fritas para que la masa quede bien crocante.', image: 'bandeja-horneada', alt: 'Bandeja de empanadas recién horneadas' },
]

const formatter = new Intl.NumberFormat('es-AR', { style: 'currency', currency: restaurant.currency, maximumFractionDigits: 0 })
export const money = (amount: number) => formatter.format(amount)
export const whatsappUrl = (message = 'Hola, quiero consultar por las empanadas y hacer un pedido.') =>
  `https://wa.me/${restaurant.whatsapp}?text=${encodeURIComponent(message)}`
