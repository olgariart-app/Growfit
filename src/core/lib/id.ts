/** randomUUID solo existe en páginas seguras. GitHub Pages y localhost lo son. */
export const newId = () => crypto.randomUUID()
