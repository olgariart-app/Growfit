import { useEffect } from 'react'
import type { ThemePreference } from '@/core/db/schema'

// index.html lee esta clave antes de cargar la app. La preferencia real vive en la base de datos.
const STORAGE_KEY = 'growfit-theme'
const GROUND = { light: '#f3f5f4', dark: '#0c110f' }

export function useTheme(preference: ThemePreference | undefined) {
  useEffect(() => {
    if (!preference) return
    const system = matchMedia('(prefers-color-scheme: dark)')

    const apply = () => {
      const theme = preference === 'dark' || (preference === 'system' && system.matches) ? 'dark' : 'light'
      document.documentElement.dataset.theme = theme
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = GROUND[theme]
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
