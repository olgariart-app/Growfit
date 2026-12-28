export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  ('standalone' in navigator && navigator.standalone === true)

/** Los iPad modernos se presentan como Mac, pero son los únicos «Mac» con pantalla táctil. */
export const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

/** Instalada en el iPhone, la app lleva su historial y su gesto de volver: ver `app/router.ts`. */
export const ownsBackGesture = () => isIOS() && isStandalone()

/** Pide al navegador que no borre los datos si falta espacio. */
export async function requestPersistentStorage(): Promise<void> {
  if (!navigator.storage?.persist) return
  if (!(await navigator.storage.persisted())) await navigator.storage.persist()
}
