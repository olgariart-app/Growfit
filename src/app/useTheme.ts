import { useEffect } from 'react'
import type { ThemePreference } from '@/core/db/schema'
import { paintStatusBar } from '@/design/statusBar'

// index.html lee esta clave antes de cargar la app. La preferencia real vive en la base de datos.
const STORAGE_KEY = 'growfit-theme'

export function useTheme(preference: ThemePreference | undefined) {
  useEffect(() => {
    if (!preference) return
    const system = matchMedia('(prefers-color-scheme: dark)')

    const apply = () => {
      const theme = preference === 'dark' || (preference === 'system' && system.matches) ? 'dark' : 'light'
      document.documentElement.dataset.theme = theme
      paintStatusBar()
    }

    apply()
    try {
      localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      // Sin localStorage solo se pierde el arranque directo en oscuro.
    }
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [preference])
}
