export interface Size {
  width: number
  height: number
}

/** Qué parte de la foto se ve: el centro, de 0 a 1 en cada eje, y cuánto se acerca. Zoom 1 llena el círculo justo. */
export interface Crop {
  x: number
  y: number
  zoom: number
}

export const MAX_ZOOM = 5
export const CENTERED: Crop = { x: 0.5, y: 0.5, zoom: 1 }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Píxeles en pantalla por cada píxel de la foto, para un círculo de diámetro `view`. */
export const scaleOf = (size: Size, view: number, zoom: number) => (view / Math.min(size.width, size.height)) * zoom

/** Nunca deja huecos: la foto siempre cubre el círculo entero. */
export function clampCrop(crop: Crop, size: Size): Crop {
  const zoom = clamp(crop.zoom, 1, MAX_ZOOM)
  const side = Math.min(size.width, size.height) / zoom
  const halfX = side / size.width / 2
  const halfY = side / size.height / 2
  return { x: clamp(crop.x, halfX, 1 - halfX), y: clamp(crop.y, halfY, 1 - halfY), zoom }
}

/** La foto sigue al dedo. `dx` y `dy` van en píxeles de pantalla. */
export function moveCrop(crop: Crop, size: Size, view: number, dx: number, dy: number): Crop {
  const scale = scaleOf(size, view, crop.zoom)
  return clampCrop({ ...crop, x: crop.x - dx / scale / size.width, y: crop.y - dy / scale / size.height }, size)
}

/** Acerca o aleja sin mover el punto que está bajo los dedos. `at` se mide desde el centro del círculo. */
export function zoomCrop(crop: Crop, size: Size, view: number, zoom: number, at = { x: 0, y: 0 }): Crop {
  const next = clamp(zoom, 1, MAX_ZOOM)
  const shift = 1 / scaleOf(size, view, crop.zoom) - 1 / scaleOf(size, view, next)
  return clampCrop(
    { x: crop.x + (at.x * shift) / size.width, y: crop.y + (at.y * shift) / size.height, zoom: next },
    size,
  )
}

/** Cuadrado de la foto original que cabe en el círculo, en sus propios píxeles. */
export function cropRect(crop: Crop, size: Size) {
  const side = Math.min(size.width, size.height) / crop.zoom
  return { left: crop.x * size.width - side / 2, top: crop.y * size.height - side / 2, side }
}
