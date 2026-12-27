import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/core/db/database'
import type { PhotoRow, ProfilePhoto } from '@/core/db/schema'
import { cropRect, type Crop } from './crop'

/** La foto se guarda reducida: basta para volver a encuadrarla y no hace pesadas las copias. */
const SOURCE_SIDE = 1280
const AVATAR_SIDE = 384

export async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

function draw(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Este navegador no puede preparar la foto')
  // Una imagen con transparencia quedaría en negro al pasarla a JPEG.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingQuality = 'high'
  paint(context)
  return canvas.toDataURL('image/jpeg', 0.86)
}

/** Lee la foto elegida, ya derecha y a un tamaño razonable. */
export async function readPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    const { naturalWidth, naturalHeight } = image
    const scale = Math.min(1, SOURCE_SIDE / Math.max(naturalWidth, naturalHeight))
    const width = Math.max(1, naturalWidth * scale)
    const height = Math.max(1, naturalHeight * scale)
    return draw(width, height, (context) => context.drawImage(image, 0, 0, width, height))
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function savePhoto(source: string, crop: Crop) {
  const image = await loadImage(source)
  const { left, top, side } = cropRect(crop, { width: image.naturalWidth, height: image.naturalHeight })
  const avatar = draw(AVATAR_SIDE, AVATAR_SIDE, (context) =>
    context.drawImage(image, left, top, side, side, 0, 0, AVATAR_SIDE, AVATAR_SIDE),
  )
  const row: PhotoRow = { id: 'photo', avatar, source, crop }
  await db.settings.put(row)
}

export const removePhoto = () => db.settings.delete('photo')

/** `undefined` mientras se lee; `null` si no hay foto. */
export const usePhoto = () =>
  useLiveQuery(async (): Promise<ProfilePhoto | null> => {
    const row = await db.settings.get('photo')
    return row?.id === 'photo' ? row : null
  }, [])
