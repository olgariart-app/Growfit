import { Component, type ReactNode } from 'react'
import { Button } from '@/design'
import css from './App.module.css'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className={css.failure} role="alert">
        <h1>Algo ha fallado al mostrar esta pantalla</h1>
        <p>Tus datos siguen guardados en este dispositivo. Vuelve a cargar la app para continuar.</p>
        <Button onClick={() => location.reload()}>Volver a cargar</Button>
      </div>
    )
  }
}
