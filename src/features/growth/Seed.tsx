import css from './GrowthScreen.module.css'
import seed from './seed.webp'

/** Semilla en su montículo sobre el disco mate, sin maceta. Es una imagen fija: la planta 3D llega en la fase 4. */
export function Seed() {
  return (
    <div className={css.stand}>
      <img src={seed} width={841} height={406} alt="Una semilla sobre un montículo de tierra" />
    </div>
  )
}
