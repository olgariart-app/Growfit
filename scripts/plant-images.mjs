// Genera las imágenes de las plantas a partir de los modelos 3D. Hace falta Playwright con Chromium.
// Uso: npm run images:plants [filtro]. Solo se vuelven a hacer las que coincidan con el filtro.
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const { chromium } = createRequire(import.meta.url)('playwright')
const filter = process.argv[2] ?? ''
const out = new URL('../src/features/growth/images/', import.meta.url)
const server = await createServer({ server: { port: 5199 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage()
const { base } = server.config
await page.goto(`http://localhost:5199${base}icons/none.txt`)
await page.setContent('')
const jobs = await page.evaluate(async (path) => {
  const { plantColors } = await import(`${path}src/features/growth/domain/colors.ts`)
  return Object.entries(plantColors).flatMap(([species, colors]) =>
    colors.map(({ id }, index) => ({ species, color: id, name: index === 0 ? species : `${species}-${id}` })),
  )
}, base)
for (const { species, color, name } of jobs.filter((job) => job.name.includes(filter))) {
  const data = await page.evaluate(
    async ([path, options]) => {
      const { createGrowthScene } = await import(`${path}src/features/growth/plant3d/index.ts`)
      const canvas = document.createElement('canvas')
      canvas.style.cssText = 'width:800px;height:800px'
      document.body.replaceChildren(canvas)
      const scene = createGrowthScene(canvas, { ...options, still: true })
      scene.resize()
      // Al doble y reducida, con bordes más limpios; el recorte quita el margen que la app deja alrededor.
      const image = Object.assign(document.createElement('canvas'), { width: 400, height: 400 })
      const context = image.getContext('2d')
      context.imageSmoothingQuality = 'high'
      context.drawImage(canvas, 40, 60, 720, 720, 0, 0, 400, 400)
      const url = image.toDataURL('image/webp', 0.9)
      scene.dispose()
      return url
    },
    [base, { species, color, stage: Number(process.env.STAGE ?? 5) }],
  )
  const file = process.env.OUT ? `${process.env.OUT}/${name}.webp` : new URL(`${name}.webp`, out)
  await writeFile(file, Buffer.from(data.split(',')[1], 'base64'))
  console.log(name)
}
await browser.close()
await server.close()
