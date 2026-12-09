import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export type LineVariant = 'cerros' | 'cardon' | 'rio' | 'camino' | 'aves'

type StrokePart = { d: string; opacity?: number; width?: number }
type CirclePart = { cx: number; cy: number; r: number; opacity?: number }

const ART: Record<LineVariant, { viewBox: string; strokeWidth: number; paths: StrokePart[]; circles?: CirclePart[] }> = {
  cerros: {
    viewBox: '0 0 1200 130',
    strokeWidth: 2.4,
    paths: [
      {
        d: 'M0 78 L90 52 L170 66 L260 30 L330 48 L420 22 L500 44 L585 30 L665 55 L760 28 L845 50 L930 34 L1020 58 L1110 40 L1200 62',
        opacity: 0.75,
      },
      {
        d: 'M0 108 L120 84 L230 98 L340 62 L430 84 L540 58 L640 88 L740 66 L850 92 L950 70 L1060 96 L1200 82',
      },
      { d: 'M252 40 l7 15 M414 32 l7 16 M754 38 l7 15 M924 44 l7 14', opacity: 0.65, width: 1.8 },
    ],
    circles: [{ cx: 1062, cy: 28, r: 12, opacity: 0.8 }],
  },
  cardon: {
    viewBox: '0 0 240 205',
    strokeWidth: 3.6,
    paths: [
      {
        d: 'M105 188 V62 a17 17 0 0 1 34 0 V188 M105 132 H90 a10 10 0 0 1 -10 -10 V96 a11 11 0 0 1 22 0 V132 H105 M139 148 H154 a10 10 0 0 1 10 10 V116 a11 11 0 0 0 -22 0 V148 H139',
      },
      { d: 'M117 54 V188 M128 54 V188', opacity: 0.55, width: 2 },
      { d: 'M28 188 H212 M52 188 l8-15 8 15 M168 188 l7-12 7 12', opacity: 0.8, width: 2.4 },
    ],
  },
  rio: {
    viewBox: '0 0 1200 130',
    strokeWidth: 2.9,
    paths: [
      { d: 'M0 66 C180 24 320 108 520 62 C720 16 860 104 1040 58 C1110 42 1160 52 1200 62' },
      { d: 'M0 90 C200 50 340 128 540 86 C740 42 880 126 1060 82 C1120 70 1170 78 1200 86', opacity: 0.55 },
      { d: 'M520 62 C482 96 432 106 382 124', opacity: 0.8, width: 2 },
    ],
    circles: [
      { cx: 298, cy: 98, r: 3.5, opacity: 0.8 },
      { cx: 762, cy: 94, r: 3.5, opacity: 0.8 },
      { cx: 982, cy: 106, r: 3.5, opacity: 0.8 },
    ],
  },
  camino: {
    viewBox: '0 0 1200 130',
    strokeWidth: 3.6,
    paths: [
      { d: 'M-10 112 C240 60 420 130 640 84 C860 38 1020 96 1210 50' },
      { d: 'M982 46 l16-20 13 15 M1030 52 l13-16 11 12', opacity: 0.75, width: 2 },
    ],
    circles: [
      { cx: 150, cy: 96, r: 3.2, opacity: 0.85 },
      { cx: 430, cy: 102, r: 3.2, opacity: 0.85 },
      { cx: 720, cy: 66, r: 3.2, opacity: 0.85 },
      { cx: 990, cy: 78, r: 3.2, opacity: 0.85 },
    ],
  },
  aves: {
    viewBox: '0 0 300 84',
    strokeWidth: 3,
    paths: [
      { d: 'M18 44 q13-11 26 0 q13-11 26 0 M112 26 q11-9 22 0 q11-9 22 0 M204 52 q12-10 24 0 q12-10 24 0' },
    ],
    circles: [{ cx: 264, cy: 20, r: 9, opacity: 0.85 }],
  },
}

function Parts({ variant }: { variant: LineVariant }) {
  const art = ART[variant]
  return (
    <>
      {art.paths.map((p, i) => (
        <path
          key={i}
          data-draw-path=""
          d={p.d}
          opacity={p.opacity ?? 1}
          strokeWidth={p.width ?? art.strokeWidth}
        />
      ))}
      {art.circles?.map((c, i) => (
        <circle key={`c${i}`} data-draw-path="" cx={c.cx} cy={c.cy} r={c.r} opacity={c.opacity ?? 1} strokeWidth={art.strokeWidth} />
      ))}
    </>
  )
}

/** SVG decorativo (solo trazo) para usar dentro del recorrido 3D, dibujado por la timeline del Journey. */
export function JourneyLine({ variant, className = '' }: { variant: LineVariant; className?: string }) {
  const art = ART[variant]
  return (
    <svg
      className={`draw-line ${className}`}
      viewBox={art.viewBox}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <Parts variant={variant} />
    </svg>
  )
}

/**
 * Línea que se dibuja sola a medida que entra en pantalla (scrub con ScrollTrigger).
 * Con movimiento reducido queda visible completa, sin animación.
 */
export function DrawLine({ variant, className = '' }: { variant: LineVariant; className?: string }) {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = ref.current
    if (!svg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.registerPlugin(ScrollTrigger)
    const ctx = gsap.context(() => {
      const targets = gsap.utils.toArray<SVGGeometryElement>('[data-draw-path]', svg)
      targets.forEach(t => {
        try {
          const len = t.getTotalLength()
          gsap.set(t, { strokeDasharray: len, strokeDashoffset: len })
        } catch {
          /* elementos sin geometría medible quedan visibles */
        }
      })
      gsap.to(targets, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: { trigger: svg, start: 'top 92%', end: 'bottom 58%', scrub: 0.6 },
      })
    }, svg)
    return () => ctx.revert()
  }, [])

  const art = ART[variant]
  return (
    <svg
      ref={ref}
      className={`draw-line ${className}`}
      viewBox={art.viewBox}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <Parts variant={variant} />
    </svg>
  )
}
