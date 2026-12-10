import pathlib

root = pathlib.Path(r"C:\Users\isaia\OneDrive\Desktop\La-casa-de-la-emapanda")

# ---------- index.html: fonts via link + preconnect ----------
p = root / "index.html"
t = p.read_text(encoding="utf-8")
anchor = '    <meta name="theme-color" content="#170f0a" />\n'
fonts = (
    '    <link rel="preconnect" href="https://fonts.googleapis.com" />\n'
    '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n'
    '    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,700;1,9..144,500&family=Source+Sans+3:wght@400;700;800&display=swap" />\n'
)
assert anchor in t
t = t.replace(anchor, anchor + fonts, 1)
t = t.replace(
    'content="Empanadas artesanales de carne y pollo, fritas o al horno, hechas a mano. Recorrelas en 3D, elegí tus favoritas y armá tu pedido."',
    'content="Empanadas artesanales de carne y pollo, fritas o al horno, hechas a mano en Animaná, Salta (Valle Calchaquí). Recorrelas en 3D, elegí tus favoritas y armá tu pedido."')
t = t.replace('content="La Casa de la Empanada — El sabor del norte, en cada mordisco"',
              'content="La Casa de la Empanada — Empanadas artesanales en Animaná, Salta"')
# og:locale after og:type
t = t.replace('<meta property="og:type" content="website" />',
              '<meta property="og:type" content="website" />\n    <meta property="og:locale" content="es_AR" />')
p.write_text(t, encoding="utf-8")

# ---------- index.css ----------
p = root / "src" / "index.css"
lines = p.read_text(encoding="utf-8").splitlines(keepends=True)
assert lines[0].startswith("@import url('https://fonts.googleapis.com"), lines[0][:60]
lines = lines[1:]
t = "".join(lines)

def sub(old, new, n=1):
    global t
    assert t.count(old) >= n, old[:70]
    t = t.replace(old, new, n)

sub("h2 { font-size:clamp(2.3rem, 5.1vw, 5.1rem); line-height:1.04; }",
    "h2 { font-size:clamp(2rem, 5.1vw, 5.1rem); line-height:1.04; }")
sub(".body-copy { color:var(--secondary,#ded0c2); font-size:clamp(.875rem, 1.35vw, 1.0625rem); line-height:1.72; text-wrap:pretty; }",
    ".body-copy { color:var(--secondary,#ded0c2); font-size:clamp(1rem, 1.35vw, 1.0625rem); line-height:1.6; text-wrap:pretty; }")
sub(".section-intro { @apply mb-10 md:mb-14; max-width:820px; }",
    ".section-intro { @apply mb-10 md:mb-14; max-width:65ch; }")
# scene h2 mins
t = t.replace("font-size:clamp(1.7rem, 3.4vw, 2.7rem)", "font-size:clamp(2rem, 3.4vw, 2.7rem)")
t = t.replace("font-size:clamp(1.8rem, 8vw, 2.5rem)", "font-size:clamp(2rem, 8vw, 2.5rem)")
t = t.replace(".scene-top-center .body-copy { font-size:.92rem; }", "")
t = t.replace(".ingredient-chips li { border:1px solid rgba(231,185,107,.45); background:rgba(231,185,107,.12); color:#f5ebdd; border-radius:999px; padding:7px 13px; font-size:.85rem; font-weight:700; }",
              ".ingredient-chips li { border:1px solid rgba(231,185,107,.45); background:rgba(231,185,107,.12); color:#f5ebdd; border-radius:999px; padding:7px 13px; font-size:.875rem; font-weight:700; }")
t = t.replace("font-size:clamp(1.75rem,3vw,3rem)", "font-size:clamp(1.75rem,3vw,2.25rem)")
t = t.replace("  .product h3 { @apply mb-2; text-wrap:initial; }", "  .product h3 { @apply mb-2; }")
# tabular numbers
t += "\n.product-bottom strong,.order-list li,.qty-count,.quantity span,.hero-index,.journey-label{ font-variant-numeric:tabular-nums; }\n"
# kicker mobile
t += "@media (max-width:480px){ .kicker{ font-size:.72rem; letter-spacing:.09em; line-height:1.4; } .kicker::before{ width:18px; } }\n"
p.write_text(t, encoding="utf-8")

# ---------- Story ingredients grid 1 col on tiny phones ----------
p = root / "src" / "components" / "Story.tsx"
t = p.read_text(encoding="utf-8")
old = "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-8"
assert old in t
t = t.replace(old, "grid grid-cols-1 min-[520px]:grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-8")
p.write_text(t, encoding="utf-8")

# ---------- textures 1024 -> 512 (faster generation) ----------
p = root / "src" / "components" / "three" / "textures.ts"
t = p.read_text(encoding="utf-8")
t = t.replace("const S = 1024", "const S = 512")
t = t.replace("for (let i = 0; i < 80; i++) {\n    const tone = rand()\n    blotch(rand() * S, rand() * S, 70 + rand() * 190,",
              "for (let i = 0; i < 80; i++) {\n    const tone = rand()\n    blotch(rand() * S, rand() * S, 35 + rand() * 95,")
t = t.replace("blotch(rand() * S, rand() * S, 12 + rand() * 52, col)", "blotch(rand() * S, rand() * S, 6 + rand() * 26, col)")
t = t.replace("ctx.lineWidth = 1.6", "ctx.lineWidth = 1.1")
t = t.replace("x += (rand() - 0.5) * 52", "x += (rand() - 0.5) * 26")
t = t.replace("y += (rand() - 0.5) * 52", "y += (rand() - 0.5) * 26")
t = t.replace("for (let i = 0; i < 150; i++) {\n    const x = rand() * S, y = rand() * S, r = 6 + rand() * 15",
              "for (let i = 0; i < 150; i++) {\n    const x = rand() * S, y = rand() * S, r = 3 + rand() * 8")
t = t.replace("const x = rand() * S, y = rand() * S, r = 24 + rand() * 80",
              "const x = rand() * S, y = rand() * S, r = 12 + rand() * 40")
p.write_text(t, encoding="utf-8")

# ---------- drop drei Float -> local Float in EmpanadaScene? separate small component in IngredientsOrbit + EmpanadaScene variant ----------
# IngredientsOrbit: replace drei Float with local component
p = root / "src" / "components" / "three" / "IngredientsOrbit.tsx"
t = p.read_text(encoding="utf-8")
t = t.replace("import { Float } from '@react-three/drei'\n", "import { useFrame } from '@react-three/fiber'\nimport type { RefObject } from 'react'\n")
float_comp = """
function Float({ children, speed = 1 }: { children: ReactNode; speed?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(state => {
    const g = ref.current
    if (!g) return
    const t = state.clock.elapsedTime
    g.position.y = Math.sin(t * speed + speed * 7) * 0.08
    g.rotation.y = Math.sin(t * speed * 0.6) * 0.12
  })
  return <group ref={ref}>{children}</group>
}
"""
t = t.replace("/**\n * Relleno como la foto de referencia", float_comp + "\n/**\n * Relleno como la foto de referencia") if "Relleno como la foto" in t else t
if "function Float" not in t:
    t = t.replace("export function Filling", float_comp + "\nexport function Filling", 1)
t = t.replace("<Float speed={1.6 + i * 0.17} rotationIntensity={0.35} floatIntensity={0.55}>", "<Float speed={1.6 + i * 0.17}>")
p.write_text(t, encoding="utf-8")
print("stage1 ok")
