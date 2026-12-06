import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import VenueInfo from '../components/VenueInfo'
import { ErrorCard } from '../components/ui'

// Dónde se juega durante el año (visible para todos los roles)
export default function SedesPublicPage() {
  const [list, setList] = useState(null)
  useEffect(() => { api('GET', '/venues/public').then(setList).catch(() => setList(false)) }, [])
  return (
    <div className="m-cascade space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 lg:space-y-0 xl:grid-cols-3">
      <h1 className="text-xs font-bold uppercase tracking-widest text-muted lg:col-span-full">Sedes</h1>
      <p className="rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-muted lg:col-span-full">Los lugares donde se juegan las fechas durante el año.</p>
      {list === null && <p className="text-muted">Cargando…</p>}
      {list === false && <ErrorCard message="No se pudieron cargar las sedes." />}
      {list?.length === 0 && <p className="text-muted">Todavía no hay sedes cargadas.</p>}
      {(list ?? []).map((v) => (
        <div key={v.id} className="space-y-1">
          <VenueInfo venue={v} />
          {v.courts ? <p className="px-2 text-xs text-muted">{v.courts} {v.courts === 1 ? 'cancha' : 'canchas'}</p> : null}
        </div>
      ))}
    </div>
  )
}
