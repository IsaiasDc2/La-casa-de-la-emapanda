import { useEffect, useRef } from 'react'

/**
 * Parallax 2.5D: la foto del plato se desplaza según su depth map (blanco = cerca).
 * Cursor en desktop; giroscopio en teléfono (iPhone pide permiso con un toque).
 * Máximo 24px, suavizado por lerp. Sin WebGL o sin imágenes: no renderiza (el fondo queda solo).
 */
export function ParallaxPlate({ active, pointerRef }: { active: boolean; pointerRef: React.RefObject<{ x: number; y: number }> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef(active)
  const startLoopRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, depth: false, stencil: false })
    if (!gl) return

    let raf = 0
    let disposed = false
    let running = false
    const cur = { x: 0, y: 0 }

    const VS = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`
    const FS = `
      precision mediump float;
      varying vec2 vUv;
      uniform sampler2D uImg;
      uniform sampler2D uDepth;
      uniform vec2 uOffset;
      uniform float uMax;
      void main(){
        vec2 uv = vUv;
        vec4 depth = texture2D(uDepth, uv);
        float d = depth.r;
        vec2 duv = uOffset * d * uMax;
        vec4 col = texture2D(uImg, uv + duv);
        // Fuera del plato la foto recortada tiene alpha 0: se descarta y se ve el fondo de cardones.
        if (col.a < 0.02) discard;
        gl_FragColor = vec4(col.rgb, col.a);
      }`
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      return sh
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const uImg = gl.getUniformLocation(prog, 'uImg')
    const uDepth = gl.getUniformLocation(prog, 'uDepth')
    const uOffset = gl.getUniformLocation(prog, 'uOffset')
    const uMax = gl.getUniformLocation(prog, 'uMax')

    const loadTex = (url: string, unit: number) => {
      const tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]))
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      const img = new Image()
      img.onload = () => {
        if (disposed) return
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.uniform1i(unit === 0 ? uImg : uDepth, unit)
        draw()
      }
      img.src = url
      return tex
    }
    const texImg = loadTex(`${import.meta.env.BASE_URL}images/empanada-plato.webp`, 0)
    const texDepth = loadTex(`${import.meta.env.BASE_URL}images/empanada-depth.webp`, 1)

    const resize = () => {
      const wrap = wrapRef.current
      if (!wrap || !canvas) return
      const rect = wrap.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      canvas.width = Math.max(1, Math.round(rect.width * dpr))
      canvas.height = Math.max(1, Math.round(rect.height * dpr))
      gl.viewport(0, 0, canvas.width, canvas.height)
      draw()
    }

    const draw = () => {
      if (disposed) return
      gl.useProgram(prog)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texImg)
      gl.uniform1i(uImg, 0)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, texDepth)
      gl.uniform1i(uDepth, 1)
      gl.uniform2f(uOffset, cur.x, cur.y)
      gl.uniform1f(uMax, 24 / Math.max(canvas.width, 1))
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const tick = () => {
      running = false
      // Fuera de pantalla: return temprano, sin reprogramar el rAF.
      if (disposed || !activeRef.current) return
      const tx = pointerRef.current?.x ?? 0
      const ty = pointerRef.current?.y ?? 0
      const dx = tx - cur.x
      const dy = ty - cur.y
      if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
        cur.x += dx * 0.08
        cur.y += dy * 0.08
        draw()
      }
      running = true
      raf = requestAnimationFrame(tick)
    }
    const startLoop = () => {
      if (disposed || running || !activeRef.current) return
      running = true
      raf = requestAnimationFrame(tick)
    }
    startLoopRef.current = startLoop
    startLoop()
    resize()
    const ro = new ResizeObserver(resize)
    if (wrapRef.current) ro.observe(wrapRef.current)

    return () => {
      disposed = true
      running = false
      if (startLoopRef.current === startLoop) startLoopRef.current = null
      cancelAnimationFrame(raf)
      ro.disconnect()
      gl.deleteTexture(texImg)
      gl.deleteTexture(texDepth)
      gl.deleteProgram(prog)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pausa cuando la sección no está visible o el canvas debe apagarse (movimiento reducido).
  // Al volver visible se rearma el loop; programa, texturas y frame quedan vivos.
  useEffect(() => {
    activeRef.current = active
    const wrap = wrapRef.current
    if (!wrap) return
    wrap.style.visibility = active ? 'visible' : 'hidden'
    if (active) startLoopRef.current?.()
  }, [active])

  return (
    <div ref={wrapRef} className="parallax-plate" aria-hidden="true">
      <canvas ref={canvasRef} className="parallax-canvas" />
    </div>
  )
}
