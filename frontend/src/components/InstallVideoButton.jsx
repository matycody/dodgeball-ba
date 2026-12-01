import { Smartphone, Play } from 'lucide-react'

// Short de YouTube que muestra cómo instalar la app en iPhone y Android
export const INSTALL_VIDEO_URL = 'https://youtube.com/shorts/FmNbf03SHI4'

// Botón redondo (mismo tamaño que el de tema) para el encabezado de las pantallas públicas
export default function InstallVideoButton({ className = '' }) {
  return (
    <a href={INSTALL_VIDEO_URL} target="_blank" rel="noopener noreferrer" aria-label="Cómo instalarla en tu celular (video)" title="Cómo instalarla (video)"
      className={'login-glass e-press relative grid h-10 w-10 place-items-center rounded-full text-fg ' + className}>
      <Smartphone size={18} />
      <Play size={9} fill="currentColor" className="absolute text-accent" />
    </a>
  )
}
