import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, matchPath, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { ITEMS, SECTIONS, navEnd } from '../lib/navConfig'

// Menú superior de la versión de PC (desde 1024 px). En el celular no se ve: ahí siguen la barra inferior y el menú hamburguesa.
const linkCls = (on) =>
  'flex h-11 items-center gap-1.5 border-b-2 px-0.5 text-sm font-semibold transition-colors ' +
  (on ? 'border-accent text-accent' : 'border-transparent text-fg hover:text-accent')

const isOn = (items, pathname) => items.some((it) => matchPath({ path: it.to, end: navEnd(it.to) }, pathname))

// Desplegable: se abre al pasar el mouse (o al tocar), se cierra al sacar el mouse, tocar afuera, con Escape o al cambiar de pantalla
function Dropdown({ label, title, items, open, setOpen }) {
  const ref = useRef(null)
  const timer = useRef(null)
  const panel = useRef(null)
  const [dx, setDx] = useState(0) // corrimiento horizontal para que el panel no se salga de la pantalla
  const { pathname } = useLocation()
  useEffect(() => { setOpen(null) }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(timer.current), [])
  useLayoutEffect(() => {
    if (!open) { setDx(0); return }
    const el = panel.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const over = r.right - (window.innerWidth - 12)
    setDx(over > 0 ? -Math.min(over, Math.max(0, r.left - 12)) : 0)
  }, [open])
  const enter = () => { clearTimeout(timer.current); setOpen(title) }
  const leave = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen((k) => (k === title ? null : k)), 150) }
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(null) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(null) }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc) }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} className="relative" onMouseEnter={enter} onMouseLeave={leave}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={enter} className={linkCls(isOn(items, pathname) || open)}>
        {label}
        <ChevronDown size={14} className={open ? 'rotate-180' : ''} />
      </button>
      {open && (
        <div ref={panel} className="absolute left-0 top-full z-40 pt-1" style={dx ? { transform: `translateX(${dx}px)` } : undefined}>
        <div role="menu" className="w-[min(34rem,90vw)] rounded-2xl border border-line bg-surface p-4 shadow-2xl">
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-widest text-accent">{title}</p>
          <div className="grid grid-cols-2 gap-0.5">
            {items.map(({ to, label: l, Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={navEnd(to)}
                role="menuitem"
                className={({ isActive }) => 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ' + (isActive ? 'bg-accent-soft text-accent' : 'text-fg hover:bg-surface-2')}
              >
                <Icon size={18} className="shrink-0" />
                {l}
              </NavLink>
            ))}
          </div>
        </div>
        </div>
      )}
    </div>
  )
}

export default function TopNav() {
  const [openKey, setOpenKey] = useState(null) // un solo desplegable abierto a la vez
  const menu = useAuthStore((s) => s.menu) ?? []
  const loggedIn = !!useAuthStore((s) => s.user)
  const partidos = menu.includes('partidos') ? ITEMS.partidos : { to: '/partidos', label: 'Partidos' }
  const fixed = [
    { to: '/', label: 'Inicio' },
    { to: '/noticias', label: 'Noticias' },
    { to: partidos.to, label: 'Partidos' },
    { to: '/liga', label: 'Competiciones' },
    ...(loggedIn ? [{ to: '/estadisticas', label: 'Ranking' }] : []),
    { to: '/predicciones', label: 'Predicciones' },
    { to: '/cronometro', label: 'Cronómetro offline' },
  ]
  const groups = SECTIONS
    .map((s) => ({ title: s.title, items: s.keys.filter((k) => menu.includes(k) && ITEMS[k]).map((k) => ITEMS[k]) }))
    .filter((g) => g.items.length > 0)
  return (
    <nav aria-label="Principal" className="hidden items-center gap-7 border-t border-line lg:flex">
      {fixed.map((it) => (
        <NavLink key={it.to + it.label} to={it.to} end={navEnd(it.to)} className={({ isActive }) => linkCls(isActive)}>{it.label}</NavLink>
      ))}
      {groups.map((g) => <Dropdown key={g.title} label={g.title} title={g.title} items={g.items} open={openKey === g.title} setOpen={setOpenKey} />)}
    </nav>
  )
}
