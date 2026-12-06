import { Link, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Menu, Search, ChevronLeft, LogIn } from 'lucide-react'
import Drawer from './Drawer'
import BottomNav from './BottomNav'
import TopNav from './TopNav'
import { useAuthStore } from '../stores/authStore'
import { useThemeStore } from '../stores/themeStore'
import UserAvatar from './UserAvatar'
import NotifBell from './NotifBell'
import { useMenuPrefs } from '../stores/menuPrefsStore'
import ServerClock from './ServerClock'
import { useTeamLogos } from '../stores/teamLogosStore'
import { installDragScroll } from '../lib/dragScroll'
import TourOverlay from './TourOverlay'
import OfflineBanner from './OfflineBanner'
import AuthBackground from './AuthBackground'
import EscudoBackground from './EscudoBackground'
import { tourSeen, useTourStore } from '../stores/tourStore'
import { tourKeyFor, startTour } from '../lib/tours'

// Se anima toda la app menos el partido en sí: el control de mesa/árbitro, el cronómetro y el partido de la organización (necesitan respuesta inmediata)
const NO_MOTION = /^\/(control\/|cronometro|admin\/partidos\/[^/]+)/

// Pantallas que ya traen su propio "volver" con el nombre de la lista a la que vuelven
const OWN_BACK = /^\/(liga|control|admin\/(torneos|equipos|partidos))\/[^/]+$/

// Pantallas ya adaptadas a PC: usan todo el ancho (1280 px); el resto queda centrado en 896 px hasta que se adapten
const WIDE_PC = /^\/(admin\/(equipos|torneos|sedes|reportes|ediciones|personas|planillas|sanciones|canchas)|control\/[^/]+|partido\/[^/]+)?$/

// Botón "Volver" para todas las pantallas internas (iOS no tiene botón de atrás)
function BackBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  if (pathname === '/' || OWN_BACK.test(pathname)) return null // solo el Inicio no lleva "Volver"
  const back = () => (window.history.state && window.history.state.idx > 0 ? navigate(-1) : navigate('/'))
  return (
    <button type="button" onClick={back} className="mb-2 inline-flex items-center gap-1 rounded-full lg:hidden border border-line bg-surface py-1.5 pl-2 pr-3.5 text-sm font-bold text-muted active:bg-surface-2">
      <ChevronLeft size={18} /> Volver
    </button>
  )
}

export default function AppLayout() {
  const [open, setOpen] = useState(false)
  const user = useAuthStore((s) => s.user)
  const menu = useAuthStore((s) => s.menu)
  const authLoading = useAuthStore((s) => s.loading)
  const fondo = useThemeStore((s) => s.fondo)
  const { pathname } = useLocation()
  const navType = useNavigationType()
  const motion = !NO_MOTION.test(pathname)
  const look = useMenuPrefs((s) => s.look)
  useEffect(() => { installDragScroll() }, [])

  // Tutorial de la pantalla: sale solo la primera vez que esta persona entra (guarda "visto" por usuario y dispositivo)
  useEffect(() => {
    if (authLoading) return undefined
    const key = tourKeyFor(pathname)
    if (!key || tourSeen(user?.id, key)) return undefined
    const t = setTimeout(() => {
      if (!useTourStore.getState().active) startTour(key, user, menu)
    }, 900) // deja que la pantalla termine de cargar
    return () => clearTimeout(t)
  }, [pathname, authLoading, user, menu])
  const loadLogos = useTeamLogos((s) => s.load)
  useEffect(() => { loadLogos() }, [loadLogos])
  useEffect(() => {
    const r = document.documentElement.style
    r.setProperty('--menu-a', look.a + '%')
    r.setProperty('--menu-da', look.da + '%')
    r.setProperty('--menu-blur', look.b + 'px')
  }, [look])

  return (
    <div className={'mx-auto flex min-h-screen max-w-2xl flex-col lg:max-w-[1280px]' + (motion ? ' motion-ok' : '')}>
      {(!user || fondo === 'cancha') && <AuthBackground still={!motion} />}
      {motion && !!user && fondo !== 'cancha' && <EscudoBackground />} {/* Fondos animados: sin sesión o con Cancha, la cancha vacía (quieta, sin animación, en las pantallas de operación); con Escudo DBA, el escudo armado de a poco (no en pantallas de operación) */}
      <header className="sticky top-0 z-30 menu-glass px-3 pb-3 sm:px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] lg:px-6 lg:pb-0">
        <div className="flex items-center gap-2 sm:gap-3 lg:pb-3">
        <button
          aria-label="Abrir menú"
          data-tour="menu"
          onClick={() => setOpen(true)}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface sm:h-11 sm:w-11"
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-extrabold leading-tight sm:text-xl">Dodgeball</p>
          <div className="truncate leading-none"><ServerClock /></div>
        </div>
        <Link to="/buscar" aria-label="Buscar" data-tour="search" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface sm:h-11 sm:w-11">
          <Search size={20} />
        </Link>
        <NotifBell />
        {user ? (
          <Link to="/perfil" data-tour="account" className="shrink-0"><UserAvatar /></Link>
        ) : (
          <Link to="/login" aria-label="Ingresar" data-tour="account" className="flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-sm font-bold text-black">
            <LogIn size={16} className="min-[400px]:hidden" /><span className="max-[399px]:hidden">Ingresar</span>
          </Link>
        )}
        </div>
        <TopNav />
      </header>

      <main className="flex-1 px-4 pb-28 pt-2 lg:px-6 lg:pb-12 lg:pt-5">
        <BackBar />
        <div key={motion ? pathname : undefined} className={(motion ? (navType === 'POP' ? 'm-page-back' : 'm-page') : '') + (WIDE_PC.test(pathname) ? '' : ' lg:mx-auto lg:max-w-4xl')}>
          <Outlet />
        </div>
      </main>

      <BottomNav />
      <Drawer open={open} onOpen={() => setOpen(true)} onClose={() => setOpen(false)} />
      <TourOverlay />
      <OfflineBanner />
    </div>
  )
}



