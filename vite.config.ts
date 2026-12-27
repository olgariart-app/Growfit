import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
}

// GitHub Pages sirve el proyecto en /<repositorio>/. El flujo de publicación
// pasa BASE_PATH con el nombre real, así que renombrar el repositorio no exige tocar código.
const base = process.env.BASE_PATH ?? '/Growfit/'

interface IosScreen {
  width: number
  height: number
  ratio: number
}

/** iOS solo muestra la imagen de arranque si su tamaño coincide exactamente con el del iPhone. */
function iosSplash(): Plugin {
  const screens = JSON.parse(
    readFileSync(new URL('./scripts/ios-screens.json', import.meta.url), 'utf8'),
  ) as IosScreen[]
  return {
    name: 'growfit-ios-splash',
    transformIndexHtml: () =>
      screens.map(({ width, height, ratio }) => ({
        tag: 'link',
        injectTo: 'head',
        attrs: {
          rel: 'apple-touch-startup-image',
          href: `${base}splash/${width}x${height}@${ratio}-v4.png`,
          media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
        },
      })),
  }
}

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(version) },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // jsPDF solo los usa para convertir HTML y SVG, algo que Growfit no hace. Pesan más que él.
      html2canvas: fileURLToPath(new URL('./src/core/lib/unused.ts', import.meta.url)),
      dompurify: fileURLToPath(new URL('./src/core/lib/unused.ts', import.meta.url)),
      canvg: fileURLToPath(new URL('./src/core/lib/unused.ts', import.meta.url)),
    },
  },
  plugins: [
    react(),
    iosSplash(),
    VitePWA({
      // «prompt»: la versión nueva espera a que la persona la acepte. Nunca recarga
      // la app por sorpresa en mitad de un entrenamiento.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/favicon-v3.png', 'icons/splash-v3.png'],
      manifest: {
        id: base,
        name: 'Growfit: entrenamiento y jardín',
        short_name: 'Growfit',
        description: 'Planifica tus rutinas, registra tus pesos y haz crecer un jardín con tu constancia.',
        lang: 'es',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        categories: ['health', 'fitness', 'lifestyle'],
        icons: [
          { src: 'icons/icon-192-v3.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512-v3.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512-v3.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Otras apps comparten el dominio github.io: el prefijo evita tocar sus cachés.
        cacheId: 'growfit',
        globPatterns: ['**/*.{js,css,html,svg,woff2,ttf}', 'assets/*.webp'],
        cleanupOutdatedCaches: true,
        navigateFallback: `${base}index.html`,
      },
    }),
  ],
  test: { environment: 'node', setupFiles: ['fake-indexeddb/auto'], include: ['src/**/*.test.ts'] },
})
