import { useEffect } from 'react'
import type { Palette, ThemePreference } from '@/core/db/schema'
import { paintStatusBar } from '@/design/statusBar'

// index.html lee estas claves antes de cargar la app. La preferencia real vive en la base de datos.
const THEME_KEY = 'growfit-theme'
const PALETTE_KEY = 'growfit-palette'

export function useTheme(preference: ThemePreference | undefined, palette: Palette | undefined) {
  useEffect(() => {
    if (!preference || !palette) return
    const system = matchMedia('(prefers-color-scheme: dark)')

    const apply = () => {
      const theme = preference === 'dark' || (preference === 'system' && system.matches) ? 'dark' : 'light'
      document.documentElement.dataset.theme = theme
      document.documentElement.dataset.palette = palette
      paintStatusBar()
    }

    apply()
    try {
      localStorage.setItem(THEME_KEY, preference)
      localStorage.setItem(PALETTE_KEY, palette)
    } catch {
      // Sin localStorage solo se pierde el arranque directo con estos colores.
    }
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [preference, palette])
}
