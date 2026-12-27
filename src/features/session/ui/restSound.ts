let context: AudioContext | null = null

/** iOS solo deja sonar si el audio se activó con un toque: se llama al marcar una serie. */
export function unlockSound() {
  try {
    context ??= new AudioContext()
    // «transient» baja la música un instante en lugar de cortarla. Solo existe en Safari.
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'transient'
    void context.resume()
  } catch {
    context = null
  }
}

/** Dos notas suaves. Si no hay audio disponible, queda el aviso en pantalla. */
export function playRestEnd() {
  if (context?.state !== 'running') return
  const start = context.currentTime
  for (const [index, frequency] of [659.25, 880].entries()) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const at = start + index * 0.18
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.35, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(at)
    oscillator.stop(at + 0.55)
  }
}
