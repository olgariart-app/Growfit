import { createContext, useContext } from 'react'

export interface Panel {
  path: string
  /** Es la pestaña elegida. Las demás siguen montadas a los lados. */
  active: boolean
  /** Está elegida o al lado, o lo ha estado: ya puede preparar lo que cuesta, como el 3D. */
  near: boolean
}

const PanelContext = createContext<Panel | null>(null)
export const PanelProvider = PanelContext.Provider

/** La pestaña que contiene esta pieza, o `null` en las pantallas que se abren encima. */
export const usePanel = () => useContext(PanelContext)
