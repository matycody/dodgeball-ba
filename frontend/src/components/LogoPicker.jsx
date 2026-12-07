import { useRef, useState } from 'react'
import { ImagePlus, Crop } from 'lucide-react'
import TeamBadge from './TeamBadge'
import ImageCropper from './ImageCropper'

const MAX = 15 * 1024 * 1024

export default function LogoPicker({ name, src, onPick, onClear, onError, disabled, label = 'Escudo' }) {
  const ref = useRef(null)
  const [crop, setCrop] = useState(null) // archivo elegido, pendiente de ajustar

  const [loading, setLoading] = useState(false)

  // Reajusta el escudo que ya está subido, sin tener que volver a elegir la imagen
  const adjustCurrent = async () => {
    setLoading(true)
    try {
      const r = await fetch(src, { cache: 'no-cache' })
      if (!r.ok) throw new Error('http')
      const b = await r.blob()
      if (!b.type.startsWith('image/')) throw new Error('tipo')
      setCrop(new File([b], 'escudo.' + (b.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/\+.*/, ''), { type: b.type }))
    } catch {
      onError?.('No se pudo cargar el escudo actual. Elegí la imagen de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const change = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return onError?.('El archivo no es una imagen')
    if (f.size > MAX) return onError?.('La imagen supera los 15 MB')
    setCrop(f)
  }

  return (
    <div className="flex items-center gap-4">
      <TeamBadge team={{ name: name || '?', logo: src }} size="lg" />
      <div className="flex flex-col items-start gap-1">
        <p className="text-xs font-bold uppercase tracking-widest text-muted">{label}</p>
        <button
          type="button"
          disabled={disabled}
          onClick={() => ref.current?.click()}
          className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm font-bold disabled:opacity-40"
        >
          <ImagePlus size={16} /> {src ? 'Cambiar imagen' : 'Elegir imagen'}
        </button>
        {src && (
          <button type="button" disabled={disabled || loading} onClick={adjustCurrent} className="flex items-center gap-1.5 text-xs font-bold text-accent disabled:opacity-40">
            <Crop size={14} /> {loading ? 'Cargando…' : 'Ajustar el escudo actual'}
          </button>
        )}
        {onClear && src && (
          <button type="button" onClick={onClear} className="text-xs font-semibold text-danger">Quitar</button>
        )}
        <p className="text-[11px] text-muted">Cualquier imagen · máx. 15 MB</p>
      </div>
      <input ref={ref} type="file" accept="image/*" onChange={change} className="hidden" />
      {crop && <ImageCropper file={crop} aspect={1} round png outW={512} title={'Ajustá: ' + label.toLowerCase()} onCancel={() => setCrop(null)} onDone={(f) => { setCrop(null); onPick(f) }} />}
    </div>
  )
}
