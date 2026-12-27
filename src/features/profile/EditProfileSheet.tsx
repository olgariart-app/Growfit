import { useRef, useState } from 'react'
import type { Profile } from '@/core/db/schema'
import { cleanUsername, saveProfile } from '@/core/db/settings'
import { Button, Sheet, TextField, toast } from '@/design'
import { Avatar } from './photo/Avatar'
import { PhotoCropper } from './photo/PhotoCropper'
import { CENTERED, type Crop } from './photo/crop'
import { readPhoto, removePhoto, savePhoto, usePhoto } from './photo/data'
import css from './Profile.module.css'

interface EditProfileSheetProps {
  open: boolean
  profile: Profile
  onClose: () => void
}

interface Framing {
  source: string
  crop: Crop
}

function PhotoActions({ name, onFrame }: { name: string; onFrame: (framing: Framing) => void }) {
  const photo = usePhoto()
  const input = useRef<HTMLInputElement>(null)

  const choose = async (file: File) => {
    try {
      onFrame({ source: await readPhoto(file), crop: CENTERED })
    } catch {
      toast.error('No se ha podido abrir esa imagen. Prueba con otra.')
    }
  }

  return (
    <div className={css.photo}>
      <Avatar name={name} />
      <div className={css.photoActions}>
        <Button type="button" variant="soft" size="compact" onClick={() => input.current?.click()}>
          {photo ? 'Cambiar foto' : 'Añadir foto'}
        </Button>
        {photo && (
          <>
            <Button type="button" variant="secondary" size="compact" onClick={() => onFrame(photo)}>
              Encuadrar
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="compact"
              onClick={() => void removePhoto().catch(() => toast.error('No se ha podido quitar la foto.'))}
            >
              Quitar
            </Button>
          </>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void choose(file)
        }}
      />
    </div>
  )
}

function FramePhoto({ framing, onDone }: { framing: Framing; onDone: () => void }) {
  const [crop, setCrop] = useState(framing.crop)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    setSaving(true)
    try {
      await savePhoto(framing.source, crop)
      onDone()
    } catch {
      setSaving(false)
      toast.error('No se ha podido guardar la foto.')
    }
  }

  return (
    <div className={css.form}>
      <p className={css.notice}>Mueve la foto con un dedo y acércala con dos.</p>
      <PhotoCropper source={framing.source} crop={crop} onChange={setCrop} />
      <div className={css.pair}>
        <Button variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button disabled={saving} onClick={() => void submit()}>
          Usar foto
        </Button>
      </div>
    </div>
  )
}

export function EditProfileSheet({ open, profile, onClose }: EditProfileSheetProps) {
  const [framing, setFraming] = useState<Framing | null>(null)
  const close = () => {
    setFraming(null)
    onClose()
  }
  return (
    <Sheet open={open} onClose={close} title={framing ? 'Encuadrar foto' : 'Tu perfil'}>
      {framing && <FramePhoto framing={framing} onDone={() => setFraming(null)} />}
      {/* Sigue montado mientras se encuadra: así no se pierde el nombre a medio escribir. */}
      <div hidden={framing !== null}>
        <ProfileForm profile={profile} onFrame={setFraming} onClose={close} />
      </div>
    </Sheet>
  )
}

interface ProfileFormProps {
  profile: Profile
  onFrame: (framing: Framing) => void
  onClose: () => void
}

function ProfileForm({ profile, onFrame, onClose }: ProfileFormProps) {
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
      <PhotoActions name={name} onFrame={onFrame} />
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
        hint="La foto, el nombre y el usuario solo se guardan en este dispositivo."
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
