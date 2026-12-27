import type { ReactNode } from 'react'
import { PALETTES, type Palette, type Preferences } from '@/core/db/schema'
import { savePreferences, usePreferences } from '@/core/db/settings'
import { paletteNames, themeNames } from '@/core/lib/labels'
import { Screen, Surface, cx, toast } from '@/design'
import css from './Appearance.module.css'

const save = (changes: Partial<Preferences>) =>
  void savePreferences(changes).catch(() => toast.error('No se ha podido guardar el cambio.'))

/** La app en pequeño, con los colores reales de esa paleta. */
function Miniature({ palette, theme = 'light', half }: { palette: Palette; theme?: 'light' | 'dark'; half?: boolean }) {
  return (
    <span className={cx(css.miniature, half && css.half)} data-palette={palette} data-theme={theme}>
      <i />
      <i />
      <i />
    </span>
  )
}

interface LooksProps<Value extends string> {
  title: string
  note?: string
  name: string
  options: readonly Value[]
  labels: Record<Value, string>
  value: Value
  onChange: (value: Value) => void
  miniature: (value: Value) => ReactNode
}

function Looks<Value extends string>({ title, note, name, options, labels, value, onChange, miniature }: LooksProps<Value>) {
  return (
    <Surface className={css.card}>
      <h2 id={name}>{title}</h2>
      {note && <p>{note}</p>}
      <div className={css.looks} role="radiogroup" aria-labelledby={name}>
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={option === value}
              onChange={() => onChange(option)}
            />
            <span className={css.look} aria-hidden="true">
              {miniature(option)}
            </span>
            {labels[option]}
          </label>
        ))}
      </div>
    </Surface>
  )
}

export function AppearanceScreen() {
  const preferences = usePreferences()
  return (
    <Screen title="Apariencia" back="/perfil">
      {preferences && (
        <>
          <Looks
            title="Modo"
            note="Automático sigue el modo de tu iPhone."
            name="theme"
            options={['light', 'dark', 'system']}
            labels={themeNames}
            value={preferences.theme}
            onChange={(theme) => save({ theme })}
            miniature={(theme) => (
              <>
                <Miniature palette={preferences.palette} theme={theme === 'dark' ? 'dark' : 'light'} />
                {theme === 'system' && <Miniature palette={preferences.palette} theme="dark" half />}
              </>
            )}
          />
          <Looks
            title="Color"
            name="palette"
            options={PALETTES}
            labels={paletteNames}
            value={preferences.palette}
            onChange={(palette) => save({ palette })}
            miniature={(palette) => <Miniature palette={palette} />}
          />
        </>
      )}
    </Screen>
  )
}
