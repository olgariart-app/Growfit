const format = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: false })

/** Lo escrito a mano, con coma o punto. Vacío o a medias es `null`. */
export function parseNumber(text: string): number | null {
  const clean = text.trim().replace(',', '.')
  const number = Number(clean)
  return clean === '' || !Number.isFinite(number) ? null : number
}

/** Quita lo que no es una cifra mientras se escribe. */
export const onlyNumber = (text: string) => text.replace(/[^\d.,]/g, '')

/** Para rellenar un campo: cero se deja vacío. */
export const fieldNumber = (value: number) => (value === 0 ? '' : format.format(value))
