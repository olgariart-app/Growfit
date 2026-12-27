import { useState } from 'react'
import type { Profile } from '@/core/db/schema'
import { cleanUsername, saveProfile } from '@/core/db/settings'
import { Button, Sheet, TextField, toast } from '@/design'
import css from './Profile.module.css'

interface EditProfileSheetProps {
  open: boolean
  profile: Profile
  onClose: () => void
}

function ProfileForm({ profile, onClose }: Omit<EditProfileSheetProps, 'open'>) {
  const [name, setName] = useState(profile.name)
  const [username, setUsername] = useState(profile.username)

  const submit = async () => {
    try {
      await saveProfile({ name, username })
      onClose()
      toast.success('Perfil guardado')
    } catch {
      toast.error('No se ha podido guardar el perfil.')
    }
  }

  return (
    <form
      className={css.form}
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <TextField
        label="Nombre"
        value={name}
        maxLength={40}
        autoComplete="given-name"
        onChange={(event) => setName(event.target.value)}
      />
      <TextField
        label="Usuario"
        prefix="@"
        value={username}
        hint="Letras, números, puntos y guiones. Solo se guarda en este dispositivo."
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        onChange={(event) => setUsername(cleanUsername(event.target.value))}
      />
      <Button type="submit" block>
        Guardar
      </Button>
    </form>
  )
}

export function EditProfileSheet({ open, profile, onClose }: EditProfileSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Tu perfil">
      <ProfileForm profile={profile} onClose={onClose} />
    </Sheet>
  )
}
