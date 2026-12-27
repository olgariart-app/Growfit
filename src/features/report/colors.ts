import type { Palette } from '@/core/db/schema'

export type Color = [number, number, number]

export interface ReportColors {
  ink: Color
  soft: Color
  faint: Color
  /** Fondo de barras y líneas finas. */
  track: Color
  /** Barras con datos. */
  mark: Color
  /** Pastel de los días entrenados y de lo destacado sobre la cabecera oscura. */
  pastel: Color
}

/** El PDF usa la paleta elegida, siempre en claro. Son los valores de `palettes.css`. */
export const reportColors: Record<Palette, ReportColors> = {
  salvia: {
    ink: [23, 35, 21],
    soft: [72, 85, 70],
    faint: [122, 130, 120],
    track: [227, 225, 213],
    mark: [104, 152, 93],
    pastel: [191, 230, 183],
  },
  lavanda: {
    ink: [31, 29, 45],
    soft: [80, 78, 95],
    faint: [125, 124, 138],
    track: [226, 222, 234],
    mark: [148, 122, 188],
    pastel: [225, 207, 255],
  },
  melocoton: {
    ink: [44, 26, 23],
    soft: [95, 75, 71],
    faint: [138, 122, 118],
    track: [233, 222, 214],
    mark: [186, 118, 82],
    pastel: [254, 205, 180],
  },
}
