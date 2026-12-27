type Name = '--ground-top' | '--white-top'

let color: Name = '--ground-top'
let from: Element | null = null

/**
 * La barra de estado del iPhone toma el color de lo que queda justo debajo. iOS elige si la hora y los iconos van en
 * blanco o en negro según ese color; una web no puede fijarlo. Hasta iOS 18 lo lee de `theme-color` y desde iOS 26,
 * de la pieza fija que hay arriba (`.status` en App.module.css).
 */
export function paintStatusBar(next = color, source = from) {
  color = next
  from = source
  const root = document.documentElement
  // Una pantalla teñida tiene su propio color; las demás, el de la paleta.
  const value = getComputedStyle(source?.isConnected ? source : root).getPropertyValue(color).trim()
  root.style.setProperty('--status', value)
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = value
}
