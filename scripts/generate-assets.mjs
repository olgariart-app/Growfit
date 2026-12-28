// Genera los iconos a partir de assets-src/.
// Solo hay que ejecutarlo al cambiar el icono: npm run assets
//   icon.png           fondo hasta el borde; iOS recorta las esquinas
//   icon-maskable.png  con más aire, porque Android puede recortar en círculo
// Al cambiar el dibujo hay que subir VERSION aquí, en vite.config.ts y en index.html:
// Safari guarda los iconos en caché por su nombre.
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const VERSION = 'v3'
const root = new URL('../', import.meta.url)
const path = (relative) => fileURLToPath(new URL(relative, root))

await mkdir(path('public/icons'), { recursive: true })

const square = (source, size, name) =>
  sharp(path(`assets-src/${source}`)).resize(size, size).png().toFile(path(`public/icons/${name}-${VERSION}.png`))

/** El icono con las esquinas ya redondeadas, para donde el sistema no lo recorta. */
const rounded = (size) => {
  const corners = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.225}"/></svg>`)
  return sharp(path('assets-src/icon.png')).resize(size, size).composite([{ input: corners, blend: 'dest-in' }]).png()
}

await square('icon.png', 180, 'apple-touch-icon')
await square('icon.png', 192, 'icon-192')
await square('icon.png', 512, 'icon-512')
await square('icon-maskable.png', 512, 'icon-maskable-512')
await rounded(64).toFile(path(`public/icons/favicon-${VERSION}.png`))
