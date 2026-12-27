// Genera las imágenes de las plantas y de los elementos del jardín a partir de los modelos 3D.
// Hace falta Playwright con Chromium. Uso: npm run images:models [filtro], por ejemplo «garden» o «tulip».
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const { chromium } = createRequire(import.meta.url)('playwright')
const filter = process.argv[2] ?? ''
const folder = (name) => new URL(`../src/features/${name}/images/`, import.meta.url)
const server = await createServer({ server: { port: 5199 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage()
page.on('pageerror', (error) => console.error(error.message))
const { base } = server.config
await page.goto(`http://localhost:5199${base}icons/none.txt`)
await page.setContent('')

const jobs = await page.evaluate(async (path) => {
  const { plantColors } = await import(`${path}src/features/growth/domain/colors.ts`)
  const { ITEM_IDS } = await import(`${path}src/features/garden/domain/catalog.ts`)
  return [
    ...Object.entries(plantColors).flatMap(([species, colors]) =>
      colors.map(({ id }, index) => ({ folder: 'growth', name: index === 0 ? species : `${species}-${id}`, plant: { species, color: id } })),
    ),
    ...ITEM_IDS.map((id) => ({ folder: 'garden', name: id })),
  ]
}, base)

for (const job of jobs.filter(({ folder: where, name }) => `${where}/${name}`.includes(filter))) {
  const data = await page.evaluate(
    async ([path, { name, plant }]) => {
      const canvas = document.createElement('canvas')
      canvas.style.cssText = 'width:800px;height:800px'
      document.body.replaceChildren(canvas)
      // Al doble y reducida, con bordes más limpios.
      const shrink = (size, [x, y, side]) => {
        const image = Object.assign(document.createElement('canvas'), { width: size, height: size })
        const context = image.getContext('2d')
        context.imageSmoothingQuality = 'high'
        context.drawImage(canvas, x, y, side, side, 0, 0, size, size)
        return image.toDataURL('image/webp', 0.9)
      }
      if (plant) {
        const { createGrowthScene } = await import(`${path}src/features/growth/plant3d/index.ts`)
        const scene = createGrowthScene(canvas, { ...plant, stage: 5, still: true })
        scene.resize()
        // El recorte quita el margen que la app deja alrededor.
        const url = shrink(400, [40, 60, 720])
        scene.dispose()
        return url
      }
      const { renderModel } = await import(`${path}src/features/garden/garden3d/portrait.ts`)
      const dispose = renderModel(canvas, name)
      const url = shrink(300, [0, 0, 800])
      dispose()
      return url
    },
    [base, job],
  )
  await writeFile(new URL(`${job.name}.webp`, folder(job.folder)), Buffer.from(data.split(',')[1], 'base64'))
  console.log(`${job.folder}/${job.name}`)
}
await browser.close()
await server.close()
