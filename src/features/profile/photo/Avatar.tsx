import { UserCircle } from '@phosphor-icons/react'
import css from './Photo.module.css'
import { usePhoto } from './data'

/** La foto o, si no hay, la inicial. Es decorativo: el nombre siempre está al lado. */
export function Avatar({ name }: { name: string }) {
  const photo = usePhoto()
  return (
    <span className={css.avatar} aria-hidden="true">
      {photo ? <img src={photo.avatar} alt="" /> : name ? name.charAt(0).toUpperCase() : <UserCircle size={52} />}
    </span>
  )
}
