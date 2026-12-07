import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Camera, Info, LogOut, Trash2 } from 'lucide-react'
import { resetTours } from '../stores/tourStore'
import { startTour } from '../lib/tours'
import { api, apiUploadPhoto } from '../lib/api'
import { useAuthStore } from '../stores/authStore'
import useNotifRefresh from '../hooks/useNotifRefresh'
import { BRANCH } from '../lib/format'
import { roleLabel } from '../lib/navConfig'
import PersonName from '../components/PersonName'
import PlayerRequestBanner from '../components/PlayerRequestBanner'
import MenuPrefsCard from '../components/MenuPrefsCard'
import CuentaCard from '../components/CuentaCard'
import SuspensionNotice from '../components/SuspensionNotice'
import AvatarPicker from '../components/AvatarPicker'
import ImageCropper from '../components/ImageCropper'
import { AccountCard } from '../components/AccountMenu'

function Card({ title, children }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5">
      <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-muted">{title}</h2>
      {children}
    </section>
  )
}

export default function PerfilPage() {
  const { user, menu, signOut, refreshProfile } = useAuthStore()
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const [sus, setSus] = useState(null)
  useEffect(() => {
    if (user?.profileId) api('GET', '/players/' + user.profileId).then((r) => setSus(r.suspension ?? null)).catch(() => {})
  }, [user?.profileId])
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [nick, setNick] = useState('')
  const [num, setNum] = useState('')
  const [birth, setBirth] = useState('')
  const [pub, setPub] = useState({ showNickname: true, showNumber: true, showAge: false, showPhoto: false })
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [picker, setPicker] = useState(false)
  const [crop, setCrop] = useState(null) // foto elegida, pendiente de ajustar

  const load = () => api('GET', '/me/profile').then(setData).catch((e) => setErr(e.message))
  useEffect(() => { load() }, [])
  useNotifRefresh(['request_', 'linked'], () => { load(); refreshProfile() })

  const p = data?.profile
  useEffect(() => {
    if (!p) return
    setNick(p.nickname ?? '')
    setNum(p.number == null ? '' : String(p.number))
    setBirth(p.birthDate ?? '')
    setPub({ showNickname: p.showNickname, showNumber: p.showNumber, showAge: p.showAge, showPhoto: p.showPhoto })
  }, [p?.nickname, p?.number, p?.birthDate, p?.showNickname, p?.showNumber, p?.showAge, p?.showPhoto])

  async function run(fn, ok) {
    setBusy(true); setErr(''); setMsg('')
    try { await fn(); if (ok) setMsg(ok) } catch (e) { setErr(e.data?.errors?.join(' · ') || e.message) } finally { setBusy(false) }
  }

  const onFile = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return setErr('El archivo no es una imagen')
    if (f.size > 15 * 1024 * 1024) return setErr('La imagen supera los 15 MB')
    setCrop(f)
  }
  const uploadCropped = (f) => {
    setCrop(null)
    run(async () => { await apiUploadPhoto(f); await load(); await refreshProfile() }, 'Foto actualizada')
  }

  const pickAvatar = (id) => {
    run(async () => { await api('PUT', '/me/photo/avatar', { id }); setPicker(false); await load(); await refreshProfile() }, 'Foto actualizada')
  }

  const saveProfile = () => {
    if (num !== '' && !/^\d{1,3}$/.test(num)) return setErr('El número tiene que estar entre 0 y 999')
    if (p?.isPlayer && pub.showAge && !birth) return setErr('Para mostrar tu edad cargá tu fecha de nacimiento')
    run(async () => {
      const body = { nickname: nick.trim() || null, number: num === '' ? null : Number(num) }
      if (p?.isPlayer) Object.assign(body, { birthDate: birth || null }, pub)
      await api('PATCH', '/me/profile', body)
      await load()
      await refreshProfile()
    }, 'Perfil guardado')
  }

  const initials = (user?.email ?? '?').slice(0, 2).toUpperCase()
  const field = 'w-full rounded-xl border border-line bg-surface-2 px-4 py-3 outline-none focus:border-accent'

  return (
    <div className="m-stagger space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 lg:space-y-0">
      {err && <p className="rounded-2xl border box-danger px-4 py-3 text-sm font-bold text-danger lg:col-span-full">{err}</p>}
      {msg && <p className="rounded-2xl border box-live px-4 py-3 text-sm font-bold text-live lg:col-span-full">{msg}</p>}
      {picker && <AvatarPicker busy={busy} onPick={pickAvatar} onClose={() => setPicker(false)} />}
      {crop && <ImageCropper file={crop} aspect={1} round outW={600} title="Ajustá tu foto" onCancel={() => setCrop(null)} onDone={uploadCropped} />}
      <div className="space-y-4 empty:hidden lg:col-span-full"><PlayerRequestBanner cta /><SuspensionNotice s={sus} self /></div>

      <div className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 lg:col-span-full">
        <div className="relative shrink-0">
          {data?.photoUrl ? (
            <img src={data.photoUrl} alt="" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <div className="grid h-20 w-20 place-items-center rounded-full bg-accent text-2xl font-extrabold text-black">{initials}</div>
          )}
          <button
            aria-label="Cambiar foto"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border border-line bg-surface-2"
          >
            <Camera size={15} />
          </button>
          <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-lg font-extrabold">
            <PersonName p={p} fallback={user?.username ?? user?.email} />
          </p>
          <p className="text-sm text-muted">{roleLabel(user, menu)}</p>
          <button disabled={busy} onClick={() => setPicker(true)} className="mt-1 mr-3 text-xs font-semibold text-accent">
            Elegir un diseño
          </button>
          {data?.photoUrl && (
            <button disabled={busy} onClick={() => run(async () => { await api('DELETE', '/me/photo'); await load(); await refreshProfile() }, 'Foto eliminada')} className="mt-1 text-xs font-semibold text-danger">
              Quitar foto
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <CuentaCard run={run} busy={busy} setErr={setErr} />
      {p && (
        <Card title="Mis datos">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Nombre</dt><dd className="truncate pl-4">{p.name}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Mail</dt><dd className="truncate pl-4">{user?.email}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">DNI</dt><dd>{p.dni}</dd></div>
            {p.sex && <div className="flex justify-between"><dt className="text-muted">Sexo</dt><dd>{p.sex === 'M' ? 'Masculino' : 'Femenino'}</dd></div>}
          </dl>
          {(p.teams ?? []).length > 0 && (
            <div className="mt-4 space-y-2">
              {p.teams.map((t) => (
                <div key={t.teamId + t.branch} className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2 text-sm">
                  <span className="font-bold">{t.name}</span>
                  <span className="text-muted">{BRANCH[t.branch] ?? t.branch}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

        <AccountCard />
      </div>

      <div className="space-y-4">
        {p && (
          <Card title={p.isPlayer ? 'Mi perfil público' : 'Apodo y número (opcional)'}>
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <label className="col-span-2 block text-xs text-muted">Apodo
                  <input className={field + ' mt-1'} placeholder="Reemplaza tu nombre en la app" maxLength={30} value={nick} onChange={(e) => setNick(e.target.value)} />
                </label>
                <label className="block text-xs text-muted">Número
                  <input className={field + ' mt-1 font-mono'} placeholder="Ej.: 7" inputMode="numeric" maxLength={3} value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, '').slice(0, 3))} />
                </label>
              </div>
              <p className="text-[11px] text-muted">Dejalos vacíos para volver a mostrar tu nombre y ocultar el número.</p>
              {p.isPlayer && (
                <>
                  <div className="border-t border-line pt-3">
                    <p className="text-xs text-muted">Cualquier persona puede ver tu banner de jugador. Elegí qué datos mostrar; tu DNI y tu mail nunca se muestran.</p>
                  </div>
                  <label className="block text-xs text-muted">Fecha de nacimiento
                    <input type="date" className={field + ' mt-1'} value={birth} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setBirth(e.target.value)} />
                  </label>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                    {[
                      ['showNickname', 'Mostrar apodo'],
                      ['showNumber', 'Mostrar número'],
                      ['showAge', 'Mostrar edad'],
                      ['showPhoto', 'Mostrar foto'],
                    ].map(([k, label]) => (
                      <label key={k} className="flex items-center gap-3 text-sm font-semibold">
                        <input type="checkbox" className="h-5 w-5 accent-accent" checked={pub[k]} onChange={(e) => setPub((x) => ({ ...x, [k]: e.target.checked }))} />
                        {label}
                      </label>
                    ))}
                  </div>
                </>
              )}
              <button disabled={busy} onClick={saveProfile} className="w-full rounded-2xl bg-accent py-3 font-extrabold text-black disabled:opacity-40">
                Guardar
              </button>
              {p.isPlayer && user?.profileId && <Link to={'/jugador/' + user.profileId} className="block text-center text-sm font-bold text-accent">Ver mi banner</Link>}
            </div>
          </Card>
        )}

        <MenuPrefsCard />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:col-span-full">
      <button
        onClick={() => { resetTours(); startTour('inicio', user, menu); navigate('/') }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3 font-bold"
      >
        <Info size={18} /> Ver los tutoriales de nuevo
      </button>

      <button onClick={() => signOut().then(() => navigate('/'))} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3 font-bold">
        <LogOut size={18} /> Cerrar sesión
      </button>
      </div>

      <div className="rounded-3xl border border-danger/40 bg-surface p-5 lg:col-span-full">
        {!confirmDelete ? (
          <button onClick={() => setConfirmDelete(true)} className="flex items-center gap-2 text-sm font-bold text-danger">
            <Trash2 size={16} /> Eliminar mi cuenta
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-bold text-danger">¿Eliminar tu cuenta? No se puede deshacer.</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setConfirmDelete(false)} className="rounded-2xl border border-line bg-surface-2 py-3 text-sm font-bold">Cancelar</button>
              <button
                disabled={busy}
                onClick={() => run(async () => { await api('DELETE', '/me', { confirm: true }); await signOut(); navigate('/') })}
                className="rounded-2xl bg-danger py-3 text-sm font-bold text-white disabled:opacity-40"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
