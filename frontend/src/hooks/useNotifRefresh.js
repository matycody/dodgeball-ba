import { useEffect, useRef } from 'react'
import { socket } from '../sockets/socket'

// Vuelve a pedir los datos de la pantalla cuando llega (en vivo) un aviso de la campana de esos tipos.
// prefixes: ['assignment_', 'request_', ...]. Así no hace falta refrescar la página a mano.
export default function useNotifRefresh(prefixes, fn, enabled = true) {
  const ref = useRef(fn)
  ref.current = fn
  const key = prefixes.join('|')
  useEffect(() => {
    if (!enabled) return
    const on = (n) => {
      const t = String(n?.type ?? '')
      if (prefixes.some((p) => t.startsWith(p))) ref.current(n)
    }
    socket.on('notif:new', on)
    return () => socket.off('notif:new', on)
  }, [enabled, key])
}
