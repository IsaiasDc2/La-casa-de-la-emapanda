import * as THREE from 'three'

function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

let crustCache: THREE.CanvasTexture | null = null
let bumpCache: THREE.CanvasTexture | null = null
let roughCache: THREE.CanvasTexture | null = null
let groundCache: THREE.CanvasTexture | null = null
let glowCache: THREE.CanvasTexture | null = null

function blisterField(S: number, rand: () => number, count: number) {
  const arr: { x: number; y: number; r: number }[] = []
  for (let i = 0; i < count; i++) arr.push({ x: rand() * S, y: rand() * S, r: 3 + rand() * 12 })
  return arr
}

/**
 * Masa horneada en 1024: base dorada, manchas grandes de tostado, ampollitas con sombra propia,
 * harina apenas visible y grietas finas. Todo se dibuja con offsets para que la textura tilee sin costura.
 * La misma canvas sirve de bumpMap (las ampollas quedan en relieve).
 */
export function crustTexture(): THREE.CanvasTexture {
  if (crustCache) return crustCache
  const S = 1024
  const rand = seeded(7)
  const c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#eec687'
  ctx.fillRect(0, 0, S, S)

  const wrapped = (fn: (x: number, y: number) => void) => {
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy)
  }
  const blotch = (x: number, y: number, r: number, col: string) => {
    wrapped((dx, dy) => {
      const rg = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
      rg.addColorStop(0, col)
      rg.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = rg
      ctx.beginPath()
      ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  // Tostado grande y mediano
  for (let i = 0; i < 80; i++) {
    const tone = rand()
    blotch(rand() * S, rand() * S, 70 + rand() * 190, tone < 0.6 ? 'rgba(150,84,26,0.13)' : 'rgba(255,214,150,0.11)')
  }
  for (let i = 0; i < 170; i++) {
    const tone = rand()
    const col = tone < 0.55 ? 'rgba(146,82,26,0.27)' : tone < 0.85 ? 'rgba(255,214,150,0.17)' : 'rgba(112,56,18,0.28)'
    blotch(rand() * S, rand() * S, 12 + rand() * 52, col)
  }
  // Ampollitas: luz arriba-izquierda + sombra abajo-derecha (relieve en el bump)
  for (let i = 0; i < 150; i++) {
    const x = rand() * S, y = rand() * S, r = 6 + rand() * 15
    wrapped((dx, dy) => {
      ctx.fillStyle = 'rgba(122,66,22,0.24)'
      ctx.beginPath()
      ctx.arc(x + dx + r * 0.35, y + dy + r * 0.4, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,228,170,0.3)'
      ctx.beginPath()
      ctx.arc(x + dx, y + dy, r * 0.72, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  // Harina apenas visible
  for (let i = 0; i < 34; i++) {
    const x = rand() * S, y = rand() * S, r = 24 + rand() * 80
    wrapped((dx, dy) => {
      const rg = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
      rg.addColorStop(0, 'rgba(250,238,210,0.15)')
      rg.addColorStop(1, 'rgba(250,238,210,0)')
      ctx.fillStyle = rg
      ctx.beginPath()
      ctx.ellipse(x + dx, y + dy, r, r * 0.62, rand() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  // Grietas finas del horneado
  ctx.strokeStyle = 'rgba(122,66,22,0.3)'
  ctx.lineWidth = 1.6
  for (let i = 0; i < 36; i++) {
    let x = rand() * S, y = rand() * S
    ctx.beginPath()
    ctx.moveTo(x, y)
    const segs = 2 + Math.floor(rand() * 3)
    for (let sLine = 0; sLine < segs; sLine++) {
      x += (rand() - 0.5) * 52
      y += (rand() - 0.5) * 52
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  // Grano fino
  for (let i = 0; i < 700; i++) {
    const x = rand() * S, y = rand() * S
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,230,180,0.3)' : 'rgba(122,66,22,0.26)'
    ctx.beginPath()
    ctx.arc(x, y, 0.8 + rand() * 2.2, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  crustCache = tex
  return tex
}

/** Relieve de la masa: ampollas elevadas con sombra, granos y poros (mapa de alturas para el bump). */
export function crustBump(): THREE.CanvasTexture {
  if (bumpCache) return bumpCache
  const S = 1024
  const rand = seeded(7)
  // Mismo orden de consumo que la textura de color para alinear las ampollas.
  for (let i = 0; i < 80; i++) { rand(); rand() }
  for (let i = 0; i < 170; i++) { rand(); rand() }
  const blisters = blisterField(S, rand, 230)
  const c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, S, S)
  const wrapped = (fn: (x: number, y: number) => void) => {
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy)
  }
  for (const b of blisters) {
    wrapped((dx, dy) => {
      const g = ctx.createRadialGradient(b.x + dx - b.r * 0.3, b.y + dy - b.r * 0.35, b.r * 0.1, b.x + dx, b.y + dy, b.r)
      g.addColorStop(0, 'rgba(255,255,255,0.95)')
      g.addColorStop(0.7, 'rgba(190,190,190,0.55)')
      g.addColorStop(1, 'rgba(90,90,90,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(b.x + dx, b.y + dy, b.r, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  for (let i = 0; i < 1400; i++) {
    const x = rand() * S, y = rand() * S, r = 0.8 + rand() * 2.4
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(40,40,40,0.3)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  bumpCache = tex
  return tex
}

/** Rugosidad variable: más lisa (brilla) en el centro dorado, más áspera en bordes tostados. */
export function crustRoughness(): THREE.CanvasTexture {
  if (roughCache) return roughCache
  const S = 512
  const rand = seeded(23)
  const c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#9a9a9a'
  ctx.fillRect(0, 0, S, S)
  const wrapped = (fn: (x: number, y: number) => void) => {
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy)
  }
  for (let i = 0; i < 120; i++) {
    const x = rand() * S, y = rand() * S, r = 10 + rand() * 70
    const dark = rand() < 0.55
    wrapped((dx, dy) => {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
      g.addColorStop(0, dark ? 'rgba(70,70,70,0.55)' : 'rgba(215,215,215,0.5)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(235,235,235,0.3)' : 'rgba(80,80,80,0.3)'
    ctx.beginPath()
    ctx.arc(rand() * S, rand() * S, 0.6 + rand() * 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  roughCache = tex
  return tex
}

export function groundTexture(): THREE.CanvasTexture {
  if (groundCache) return groundCache
  const rand = seeded(23)
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#9c5330'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 4200; i++) {
    const tones = ['rgba(70,34,20,0.25)', 'rgba(214,140,84,0.22)', 'rgba(120,62,34,0.28)', 'rgba(240,190,130,0.16)']
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)]
    ctx.beginPath()
    ctx.arc(rand() * 512, rand() * 512, 0.8 + rand() * 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(7, 7)
  tex.colorSpace = THREE.SRGBColorSpace
  groundCache = tex
  return tex
}

export function glowTexture(): THREE.CanvasTexture {
  if (glowCache) return glowCache
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,225,170,1)')
  g.addColorStop(0.4, 'rgba(255,190,110,0.55)')
  g.addColorStop(1, 'rgba(255,170,90,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  glowCache = new THREE.CanvasTexture(c)
  return glowCache
}
