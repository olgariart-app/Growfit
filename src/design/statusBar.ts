type Name = '--ground-top' | '--white-top'

let color: Name = '--ground-top'
let from: Element | null = null

/** La barra de estado del iPhone toma el color de lo que queda justo debajo. */
export function paintStatusBar(next = color, source = from) {
  color = next
  from = source
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  // Una pantalla teñida tiene su propio color; las demás, el de la paleta.
  const element = source?.isConnected ? source : document.documentElement
  if (meta) meta.content = getComputedStyle(element).getPropertyValue(color).trim()
}
