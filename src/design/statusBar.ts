let color: '--ground-top' | '--white-top' = '--ground-top'

/** La barra de estado del iPhone toma el color de lo que queda justo debajo. */
export function paintStatusBar(next = color) {
  color = next
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue(color).trim()
}
