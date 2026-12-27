import plot from './plot.webp'

/** Parcela vacía. Es una imagen fija: el jardín 3D llega en la fase 5. */
export function Plot({ className, alt = '' }: { className?: string; alt?: string }) {
  return <img src={plot} width={920} height={628} alt={alt} className={className} />
}
