import * as THREE from 'three'

function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

let crustCache: THREE.CanvasTexture | null = null
let groundCache: THREE.CanvasTexture | null = null
let glowCache: THREE.CanvasTexture | null = null

/** Masa dorada: degradado cálido + manchas de horno y granos tostados. */
export function crustTexture(): THREE.CanvasTexture {
  if (crustCache) return crustCache
  const rand = seeded(7)
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#e9ae5e'
  ctx.fillRect(0, 0, 512, 512)
  // Manchas de horno (dibujadas con offsets para que la textura tilee sin costura)
  for (let i = 0; i < 260; i++) {
    const x = rand() * 512, y = rand() * 512, r = 4 + rand() * 26
    const tone = rand()
    const col = tone < 0.55 ? 'rgba(146,82,26,0.20)' : tone < 0.85 ? 'rgba(255,214,150,0.16)' : 'rgba(112,56,18,0.26)'
    for (const dx of [-512, 0, 512]) {
      for (const dy of [-512, 0, 512]) {
        const rg = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
        rg.addColorStop(0, col)
        rg.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = rg
        ctx.beginPath()
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  // Burbujitas de la masa
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,230,180,0.35)' : 'rgba(122,66,22,0.30)'
    ctx.beginPath()
    ctx.arc(rand() * 512, rand() * 512, 0.6 + rand() * 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  // Harina apenas visible en la superficie
  for (let i = 0; i < 46; i++) {
    const x = rand() * 512, y = rand() * 512, r = 8 + rand() * 30
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r)
    rg.addColorStop(0, 'rgba(250,238,210,0.13)')
    rg.addColorStop(1, 'rgba(250,238,210,0)')
    ctx.fillStyle = rg
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 0.6, rand() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  // Grietas finas del horneado
  ctx.strokeStyle = 'rgba(122,66,22,0.32)'
  ctx.lineWidth = 1.1
  for (let i = 0; i < 30; i++) {
    let x = rand() * 512, y = rand() * 512
    ctx.beginPath()
    ctx.moveTo(x, y)
    const segs = 2 + Math.floor(rand() * 3)
    for (let sLine = 0; sLine < segs; sLine++) {
      x += (rand() - 0.5) * 26
      y += (rand() - 0.5) * 26
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(0.32, 0.32)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  crustCache = tex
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
