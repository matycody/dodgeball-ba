import { useEffect, useMemo, useRef, useState } from 'react'
import { X, ZoomIn, ZoomOut } from 'lucide-react'

// Ajuste de imagen antes de subirla: se mueve y se acerca/aleja dentro de un marco con la proporción final,
// y lo que queda en el marco es lo que se sube (así en la web siempre se ve prolijo).
// aspect: ancho/alto del marco (1 = cuadrado, 2 = apaisado). round: muestra la guía circular (fotos de perfil).
// png: conserva transparencia (escudos). outW: ancho final en píxeles.
export default function ImageCropper({ file, aspect = 1, round = false, png = false, outW = 600, title = 'Ajustá la imagen', onDone, onCancel }) {
  const url = useMemo(() => URL.createObjectURL(file), [file])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  const [img, setImg] = useState(null)
  const [bad, setBad] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [off, setOff] = useState({ x: 0, y: 0 }) // desplazamiento del centro de la imagen respecto del centro del marco, en px del marco
  const [busy, setBusy] = useState(false)
  const drag = useRef(null)
  const ptrs = useRef(new Map()) // punteros activos (1 dedo = mover, 2 dedos = pellizcar para zoom)
  const pinch = useRef(null)

  const FW = Math.min(typeof window === 'undefined' ? 320 : window.innerWidth - 72, aspect > 1 ? 440 : 380)
  const FH = FW / aspect

  useEffect(() => {
    const i = new Image()
    i.onload = () => setImg(i)
    i.onerror = () => setBad(true)
    i.src = url
  }, [url])

  const cover = img ? Math.max(FW / img.naturalWidth, FH / img.naturalHeight) : 1
  const contain = img ? Math.min(FW / img.naturalWidth, FH / img.naturalHeight) : 1
  const minZoom = contain / cover // <1: permite achicar hasta que entre entera
  const scale = cover * zoom
  const dw = img ? img.naturalWidth * scale : 0
  const dh = img ? img.naturalHeight * scale : 0

  // La imagen no puede dejar huecos si cubre el marco; si es más chica, queda centrada en ese eje
  const clamp = (o, z = zoom) => {
    if (!img) return o
    const w = img.naturalWidth * cover * z
    const h = img.naturalHeight * cover * z
    const mx = Math.max(0, (w - FW) / 2)
    const my = Math.max(0, (h - FH) / 2)
    return { x: Math.min(mx, Math.max(-mx, o.x)), y: Math.min(my, Math.max(-my, o.y)) }
  }
  const setZ = (z) => {
    const nz = Math.min(4, Math.max(minZoom, z))
    setZoom(nz)
    setOff((o) => clamp(o, nz))
  }

  const dist = () => { const [a, b] = [...ptrs.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1 }
  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.current.size === 2) { pinch.current = { d: dist(), z: zoom }; drag.current = null }
    else drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }
  }
  const move = (e) => {
    if (!ptrs.current.has(e.pointerId)) return
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.current.size === 2 && pinch.current) { setZ(pinch.current.z * dist() / pinch.current.d); return }
    if (!drag.current) return
    setOff(clamp({ x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y }))
  }
  const up = (e) => {
    ptrs.current.delete(e.pointerId)
    pinch.current = null
    const rest = [...ptrs.current.values()][0]
    drag.current = rest ? { x: rest.x, y: rest.y, ox: off.x, oy: off.y } : null
  }
  const frame = useRef(null)
  const zRef = useRef(null)
  zRef.current = (dy) => setZ(zoom * (dy < 0 ? 1.08 : 1 / 1.08))
  useEffect(() => { // listener nativo para poder frenar el scroll de la página al usar la rueda
    const el = frame.current
    if (!el) return undefined
    const h = (e) => { e.preventDefault(); zRef.current(e.deltaY) }
    el.addEventListener('wheel', h, { passive: false })
    return () => el.removeEventListener('wheel', h)
  }, [img, bad])

  const done = () => {
    if (!img) return
    setBusy(true)
    const r = outW / FW
    const c = document.createElement('canvas')
    c.width = Math.round(outW)
    c.height = Math.round(FH * r)
    const ctx = c.getContext('2d')
    if (!png) { ctx.fillStyle = '#111'; ctx.fillRect(0, 0, c.width, c.height) }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, (FW / 2 + off.x - dw / 2) * r, (FH / 2 + off.y - dh / 2) * r, dw * r, dh * r)
    c.toBlob((b) => {
      setBusy(false)
      if (!b) return setBad(true)
      const base = (file.name || 'imagen').replace(/\.[^.]+$/, '')
      onDone(new File([b], base + (png ? '.png' : '.jpg'), { type: png ? 'image/png' : 'image/jpeg' }))
    }, png ? 'image/png' : 'image/jpeg', 0.92)
  }

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-3" onClick={onCancel}>
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" aria-label="Cerrar" onClick={onCancel} className="grid h-9 w-9 place-items-center rounded-full bg-surface-2"><X size={16} /></button>
        </div>

        {bad ? (
          <p className="rounded-2xl bg-surface-2 px-4 py-6 text-center text-sm font-bold text-danger">No se pudo leer la imagen. Probá con otra.</p>
        ) : (
          <>
            <div
              ref={frame}
              className="relative mx-auto touch-none select-none overflow-hidden rounded-2xl border border-line bg-[repeating-conic-gradient(var(--surface-2)_0%_25%,var(--surface)_0%_50%)] [background-size:16px_16px] cursor-grab active:cursor-grabbing"
              style={{ width: FW, height: FH }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            >
              {img && (
                <img
                  src={url}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute max-w-none"
                  style={{ width: dw, height: dh, left: FW / 2 + off.x - dw / 2, top: FH / 2 + off.y - dh / 2 }}
                />
              )}
              {round && <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgba(0,0,0,0.55)] ring-2 ring-white/70" />}
            </div>

            <div className="mx-auto mt-4 flex items-center gap-3" style={{ width: FW }}>
              <ZoomOut size={18} className="shrink-0 text-muted" />
              <input
                type="range"
                aria-label="Zoom"
                min={minZoom}
                max={4}
                step="0.01"
                value={zoom}
                onChange={(e) => setZ(Number(e.target.value))}
                className="h-2 w-full accent-[var(--accent)]"
              />
              <ZoomIn size={18} className="shrink-0 text-muted" />
            </div>
            <p className="mt-2 text-center text-xs text-muted">Arrastrá la imagen para moverla; con dos dedos, la rueda o el deslizador la agrandás o achicás.</p>
          </>
        )}

        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onCancel} className="flex-1 rounded-2xl border border-line bg-surface-2 py-3 text-sm font-bold">Cancelar</button>
          <button type="button" onClick={done} disabled={!img || busy || bad} className="flex-1 rounded-2xl bg-accent py-3 text-sm font-extrabold text-black disabled:opacity-40">{busy ? 'Procesando…' : 'Usar imagen'}</button>
        </div>
      </div>
    </div>
  )
}
