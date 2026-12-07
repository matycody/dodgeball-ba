import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Info, LogIn, LogOut, Presentation } from 'lucide-react'
import { LANDING_KEY } from '../pages/LandingPage'
import { tourKeyFor, startTour } from '../lib/tours'
import { useAuthStore } from '../stores/authStore'
import { useMenuPrefs, sortKeys } from '../stores/menuPrefsStore'
import { ITEMS, REPORTAR, generalFor, navEnd } from '../lib/navConfig'
import UserAvatar from './UserAvatar'

// Versión de PC: reemplaza al menú lateral. Estas opciones salen al pasar el mouse por la foto de perfil y también están dentro de Mi perfil.
// Competiciones, Ranking y Partidos ya están en el menú superior, así que no se repiten.
const EN_MENU_SUPERIOR = ['/liga', '/estadisticas', '/partidos', '/predicciones', '/cronometro']

const rowCls = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold'

function AccountLinks({ skipPerfil = false }) {
  const { user, menu, signOut } = useAuthStore()
  const order = useMenuPrefs((s) => s.byUser[user?.id]?.order)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const tourKey = tourKeyFor(pathname)
  const general = generalFor(menu, !!user).filter((g) => !EN_MENU_SUPERIOR.includes(g.to))
  const sorted = sortKeys(general.map((g) => g.to), order?.General).map((to) => general.find((g) => g.to === to))
  const link = ({ to, label, Icon }) => (
    <NavLink key={to} to={to} end={navEnd(to)} className={({ isActive }) => rowCls + (isActive ? ' bg-accent-soft text-accent' : ' text-fg hover:bg-surface-2')}>
      <Icon size={18} className="shrink-0" />
      {label}
    </NavLink>
  )
  return (
    <div className="space-y-0.5">
      {user && !skipPerfil && menu.includes('perfil') && link(ITEMS.perfil)}
      {sorted.map(link)}
      <div className="my-1.5 border-t border-line" />
      {link(REPORTAR)}
      {tourKey && (
        <button type="button" onClick={() => startTour(tourKey, user, menu)} className={rowCls + ' text-fg hover:bg-surface-2'}>
          <Info size={18} className="shrink-0" /> Ver tutorial de esta pantalla
        </button>
      )}
      {user ? (
        <button type="button" onClick={() => signOut().then(() => navigate('/'))} className={rowCls + ' text-danger hover:bg-surface-2'}>
          <LogOut size={18} className="shrink-0" /> Cerrar sesión
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={() => { try { sessionStorage.removeItem(LANDING_KEY) } catch { /* sin storage */ } navigate('/', { state: { t: Date.now() } }) }}
            className={rowCls + ' text-fg hover:bg-surface-2'}
          >
            <Presentation size={18} className="shrink-0" /> Volver a la presentación
          </button>
          <Link to="/login" className={rowCls + ' text-accent hover:bg-surface-2'}><LogIn size={18} className="shrink-0" /> Ingresar / Registrarse</Link>
        </>
      )}
    </div>
  )
}

// Foto de perfil del encabezado: al pasar el mouse (solo PC) se despliegan las opciones; al tocarla va a Mi perfil
export function AccountMenu() {
  const user = useAuthStore((s) => s.user)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const timer = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc) }
  }, [open])
  const enter = () => { clearTimeout(timer.current); setOpen(true) }
  const leave = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 150) }
  return (
    <div ref={ref} className="relative shrink-0" onMouseEnter={enter} onMouseLeave={leave}>
      {user ? (
        <Link to="/perfil" data-tour="account" aria-haspopup="menu" aria-expanded={open} className="block"><UserAvatar /></Link>
      ) : (
        <Link to="/login" data-tour="account" aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-sm font-bold text-black">
          <LogIn size={16} className="min-[400px]:hidden" /><span className="max-[399px]:hidden">Ingresar</span>
        </Link>
      )}
      {open && (
        <div className="absolute right-0 top-full z-40 hidden pt-2 lg:block">
          <div role="menu" className="max-h-[calc(100vh-6rem)] w-72 overflow-y-auto rounded-2xl border border-line bg-surface p-3 shadow-2xl">
            <AccountLinks />
          </div>
        </div>
      )}
    </div>
  )
}

// Las mismas opciones dentro de Mi perfil (solo PC)
export function AccountCard() {
  return (
    <section className="hidden rounded-3xl border border-line bg-surface p-3 lg:block">
      <p className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-widest text-accent">Más opciones</p>
      <div className="grid grid-cols-2 gap-x-2">
        <AccountLinks skipPerfil />
      </div>
    </section>
  )
}
