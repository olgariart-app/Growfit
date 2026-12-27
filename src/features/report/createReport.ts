import { jsPDF } from 'jspdf'
import { buildReport, type ReportInput } from './buildReport'
import boldUrl from './fonts/HankenGrotesk-700.ttf?url'
import regularUrl from './fonts/HankenGrotesk-400.ttf?url'

async function addFont(doc: jsPDF, url: string, style: 'normal' | 'bold') {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`No se ha podido leer la fuente (${response.status})`)
  let binary = ''
  for (const byte of new Uint8Array(await response.arrayBuffer())) binary += String.fromCharCode(byte)
  doc.addFileToVFS(`hanken-${style}.ttf`, btoa(binary))
  doc.addFont(`hanken-${style}.ttf`, 'Hanken', style)
}

/** Este módulo se importa solo al crear un PDF: así jsPDF no ralentiza el arranque. */
export async function createReport(input: ReportInput): Promise<File> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  await Promise.all([addFont(doc, regularUrl, 'normal'), addFont(doc, boldUrl, 'bold')])
  const { kind, start } = input.period
  const suffix = kind === 'year' ? `${start.getFullYear()}` : `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`
  return new File([buildReport(doc, input).output('blob')], `growfit-progreso-${suffix}.pdf`, { type: 'application/pdf' })
}
