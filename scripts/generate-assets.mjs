// Genera iconos y pantallas de carga a partir de assets-src/icon.svg.
// Solo hay que ejecutarlo al cambiar el icono: npm run assets
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const root = new URL('../', import.meta.url)
const icon = await readFile(new URL('assets-src/icon.svg', root), 'utf8')
const mark = icon.replace(/<rect id="ground"[^>]*\/>/, '')
const screens = JSON.parse(await readFile(new URL('scripts/ios-screens.json', root), 'utf8'))

await mkdir(new URL('public/icons/', root), { recursive: true })
await mkdir(new URL('public/splash/', root), { recursive: true })
const out = (path) => new URL(`public/${path}`, root).pathname

const render = (svg, size) => sharp(Buffer.from(svg), { density: 192 }).resize(size, size).png()

await render(icon, 192).toFile(out('icons/icon-192.png'))
await render(icon, 512).toFile(out('icons/icon-512.png'))
await render(icon, 180).toFile(out('icons/apple-touch-icon.png'))

// Android recorta los iconos adaptables: el dibujo se reduce para caber en la zona segura.
const ground = icon.match(/<rect id="ground"[^>]*\/>/)[0]
const maskable = icon.replace(ground, `${ground}<g transform="translate(56 56) scale(.78)">`).replace('</svg>', '</g></svg>')
await render(maskable, 512).toFile(out('icons/icon-maskable-512.png'))
await writeFile(out('icons/favicon.svg'), mark)

for (const { width, height, ratio } of screens) {
  const logo = await render(mark, 96 * ratio).toBuffer()
  await sharp({ create: { width: width * ratio, height: height * ratio, channels: 3, background: '#eeefec' } })
    .composite([{ input: logo, gravity: 'center' }])
    .png({ palette: true })
    .toFile(out(`splash/${width}x${height}@${ratio}.png`))
}
